"""
Service content generation with parallel execution.

Generates service pages, per-service FAQs, and per-service reviews.
Uses ThreadPoolExecutor for ~3-4x speedup over sequential generation.
"""

from __future__ import annotations

import json
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any

from src.nodes.prompts import (
    SERVICE_PAGE_PROMPT,
    SERVICE_FAQ_PROMPT,
    SERVICE_REVIEWS_PROMPT,
    SCENARIO_PAGE_PROMPT,
)
from src.nodes.content_helpers import parse_json, parse_json_list, enforce_seo_limits, safe_invoke

import re

# ─────────────────────────────────────────────────────────────────────
# Link sanitizer — strips hallucinated URLs from LLM output
# ─────────────────────────────────────────────────────────────────────

_MD_LINK_RE = re.compile(r'\[([^\]]+)\]\((/[^)]+)\)')


def _sanitize_links(content: dict, valid_slugs: set[str]) -> dict:
    """Remove markdown links whose URLs don't match any real page.

    Keeps the anchor text but drops the broken link.
    Works on sections[].body, sections[].items[], and checklist[].
    """
    # Build set of all valid internal paths
    valid_paths = {f"/services/{slug}" for slug in valid_slugs}
    # Also allow static pages
    valid_paths.update([
        "/", "/about", "/faq", "/process", "/contact", "/reviews",
        "/why-choose-us", "/service-area", "/rebates-incentives",
        "/licenses-certifications", "/blog", "/services",
    ])

    def _clean(text: str) -> str:
        """Replace broken markdown links with just the anchor text."""
        def _replacer(m):
            anchor, url = m.group(1), m.group(2)
            if url in valid_paths:
                return m.group(0)  # Keep valid link
            return anchor  # Strip broken link, keep text
        return _MD_LINK_RE.sub(_replacer, text)

    # Sanitize sections
    for section in content.get("sections", []):
        if "body" in section and section["body"]:
            section["body"] = _clean(section["body"])
        for i, item in enumerate(section.get("items", []) or []):
            section["items"][i] = _clean(item)

    # Sanitize checklist (scenario pages)
    for i, item in enumerate(content.get("checklist", []) or []):
        content["checklist"][i] = _clean(item)

    # Sanitize hero
    hero = content.get("hero", {})
    if hero.get("subheadline"):
        hero["subheadline"] = _clean(hero["subheadline"])

    return content


# ─────────────────────────────────────────────────────────────────────
# Image manifest + authentic caption generation
# ─────────────────────────────────────────────────────────────────────

_DURATIONS = ["same-day", "next-day", "2-day", "3-day", "4-day", "half-day", "full-day", "weekend"]

# Varied, natural caption templates for EV charger installation
_CAPTION_TEMPLATES = [
    "{scene} EV charger installation — {duration} project, {property} in {city}",
    "Complete {service_lower} in {scene} — {property}, {city}",
    "{property} {scene} — {duration} {service_lower} project in {city}",
    "Professional {service_lower}: {scene}, {property} near {city}",
    "{duration} {service_lower} — {scene}, {city} area {property}",
    "{service_lower} completed in {scene} — {city} area {property}",
]

_ALT_TEMPLATES = [
    "{service} installed in {scene}, {city} {state}",
    "{service} — {scene} of {property} in {city}, {state}",
    "Professional {service_lower} in {city} {property} {scene}",
]


def _load_image_manifest(site_slug: str) -> list[dict]:
    """Load a **unified** image manifest for caption / alt-text generation.

    Resolution order:
      1. Site-specific Gemini-generated manifest
         (input/generated-images/{slug}/gen-manifest.json)
      2. Shared EV image pool metadata
         (input/ev-images-db/ev-metadata.json)

    Every entry returned is normalised to at least::

        {"filename": str, "scene": str, "property_type": str,
         "description": str, "service": str}

    so downstream helpers never have to guess which source was used.
    """
    import json
    from pathlib import Path

    raw: list[dict] = []

    # 1. Site-specific generated images — new manifest.json format
    gen_path = Path("input") / "generated-images" / site_slug / "manifest.json"
    # Also check legacy gen-manifest.json name
    if not gen_path.exists():
        gen_path = Path("input") / "generated-images" / site_slug / "gen-manifest.json"
    if gen_path.exists():
        try:
            with open(gen_path) as f:
                raw = json.load(f)
        except (json.JSONDecodeError, IOError):
            raw = []

    # 2. Fallback — shared EV image pool
    if not raw:
        pool_path = Path("input") / "ev-images-db" / "ev-metadata.json"
        if pool_path.exists():
            try:
                with open(pool_path) as f:
                    raw = json.load(f)
            except (json.JSONDecodeError, IOError):
                raw = []

    # Normalise every entry so callers never need to check optional keys.
    # New manifest format uses {filename, label, cached/failed};
    # old format uses {filename, scene, property_type, service, description}.
    normalised: list[dict] = []
    for entry in raw:
        fname = entry.get("filename", "")
        # Derive slug from filename: svc-{slug}.jpg -> {slug}
        slug_from_file = ""
        if fname.startswith("svc-"):
            slug_from_file = fname[4:].replace(".jpg", "")
        normalised.append({
            "filename":        fname,
            "slug":            slug_from_file,
            "scene":           entry.get("scene", "garage installation"),
            "property_type":   entry.get("property_type", "residence"),
            "description":     entry.get("description", entry.get("label", "")),
            "service":         entry.get("service", entry.get("label", "")),
            "is_home_gallery":  entry.get("is_home_gallery", False),
        })
    return normalised


def _build_caption(manifest_entry: dict, svc_name: str, city: str, region: str, idx: int) -> str:
    """Build an authentic caption from manifest metadata."""
    scene = manifest_entry.get("scene", "garage")
    prop = manifest_entry.get("property_type", "residence")
    duration = _DURATIONS[idx % len(_DURATIONS)]
    template = _CAPTION_TEMPLATES[idx % len(_CAPTION_TEMPLATES)]
    return template.format(
        scene=scene,
        property=prop,
        city=city,
        region=region,
        duration=duration,
        service_lower=svc_name.lower(),
    )


def _build_alt(manifest_entry: dict, svc_name: str, city: str, bstate: str, idx: int) -> str:
    """Build an authentic alt text from manifest metadata."""
    scene = manifest_entry.get("scene", "garage")
    prop = manifest_entry.get("property_type", "residence")
    template = _ALT_TEMPLATES[idx % len(_ALT_TEMPLATES)]
    return template.format(
        scene=scene,
        property=prop,
        city=city,
        state=bstate,
        service=svc_name,
        service_lower=svc_name.lower(),
    )


# ─────────────────────────────────────────────────────────────────────
# Related-pages builder for in-text cross-linking
# ─────────────────────────────────────────────────────────────────────

# Semantic affinity map for EV charger services
_SERVICE_AFFINITY: dict[str, list[str]] = {
    "home": ["residential", "garage", "level 2", "charger", "installation", "outlet"],
    "tesla": ["wall connector", "supercharger", "model 3", "model y", "ev", "charger"],
    "commercial": ["fleet", "parking", "workplace", "business", "level 2", "multi"],
    "panel": ["upgrade", "electrical", "200 amp", "breaker", "capacity", "load"],
    "permit": ["inspection", "code", "compliance", "city", "permit", "licensed"],
    "garage": ["outdoor", "home", "residential", "weatherproof", "level 2", "installation"],
    "multifamily": ["apartment", "condo", "hoa", "stacked", "shared", "tenants"],
    "fleet": ["commercial", "depot", "workplace", "business", "fast charger", "dc"],
    "repair": ["troubleshooting", "diagnostic", "maintenance", "broken", "fault", "service"],
    "inspection": ["readiness", "assessment", "wiring", "panel", "audit", "ev ready"],
    "rebate": ["incentive", "utility", "xcel", "dakota", "connexus", "tax credit", "savings"],
    "solar": ["powerwall", "battery", "tesla", "energy", "storage", "pv"],
    "smart": ["managed", "schedule", "app", "controls", "smart home", "wifi"],
    "dc fast": ["dcfc", "level 3", "commercial", "quick charge", "rapid", "ccs"],
    "rv": ["campsite", "outdoor", "50 amp", "travel", "nema", "hookup"],
}

# Static pages that are relevant for cross-linking from service pages
_STATIC_PAGES_FOR_LINKING = [
    ("/process", "our installation process"),
    ("/rebates-incentives", "EV charger rebates and incentives"),
    ("/service-area", "our service area"),
    ("/faq", "frequently asked questions"),
    ("/about", "about our company"),
    ("/why-choose-us", "why choose us"),
    ("/reviews", "customer reviews"),
]


def _build_related_pages(
    current_slug: str,
    services: list[dict],
    max_service_links: int = 5,
    max_static_links: int = 3,
) -> str:
    """Build a formatted string of related page URLs for in-text cross-linking."""
    # Score other services by semantic affinity
    current_name_lower = ""
    for s in services:
        if s["slug"] == current_slug:
            current_name_lower = s["name"].lower()
            break

    # Collect affinity keywords for this service
    my_keywords: set[str] = set()
    for keyword, related in _SERVICE_AFFINITY.items():
        if keyword in current_name_lower:
            my_keywords.update(related)
            my_keywords.add(keyword)

    # Score each other service
    scored: list[tuple[int, dict]] = []
    for s in services:
        if s["slug"] == current_slug:
            continue
        other_name_lower = s["name"].lower()
        score = 0
        for kw in my_keywords:
            if kw in other_name_lower:
                score += 2
        # Also check description
        other_desc_lower = s.get("short_description", "").lower()
        for kw in my_keywords:
            if kw in other_desc_lower:
                score += 1
        scored.append((score, s))

    # Sort by score desc, then by name for stability
    scored.sort(key=lambda x: (-x[0], x[1]["name"]))
    top_services = [s for _, s in scored[:max_service_links]]

    # If we didn't get enough via affinity, fill from the rest
    if len(top_services) < max_service_links:
        remaining = [s for _, s in scored[max_service_links:]]
        top_services.extend(remaining[:max_service_links - len(top_services)])

    # Build the formatted string
    lines: list[str] = []
    for s in top_services:
        lines.append(f"- {s['name']}: /services/{s['slug']}")

    # Add static pages
    for href, label in _STATIC_PAGES_FOR_LINKING[:max_static_links]:
        lines.append(f"- {label}: {href}")

    return "\n".join(lines) if lines else "No related pages available."


def _generate_scenario_service(
    llm,
    llm_small,
    svc: dict,
    svc_index: int,
    business: dict,
    city: str,
    bstate: str,
    region: str,
    vertical_name: str,
    local_details: str,
    tone: str,
    seo_guidelines: str,
    services: list[dict],
    log_lines: list[str],
    owner_name: str = "",
    years_experience: int = 0,
    slogan: str = "",
) -> dict:
    """Generate scenario-tier service content with a single LLM call."""
    log_lines.append(f"  Using SCENARIO_PAGE_PROMPT (1 LLM call, no images)")

    related_pages = _build_related_pages(svc["slug"], services)

    chain = SCENARIO_PAGE_PROMPT | llm
    raw = safe_invoke(chain, {
        "tone": tone,
        "seo_guidelines": seo_guidelines,
        "business_name": business["name"],
        "city": city,
        "state": bstate,
        "region": region,
        "service_name": svc["name"],
        "service_description": svc["short_description"],
        "content_guidelines": svc.get("content_guidelines", ""),
        "keywords": ", ".join(svc.get("keywords", [])),
        "local_details": local_details,
        "service_slug": svc["slug"],
        "buyer_segment": svc.get("buyer_segment", "general homeowners"),
        "scenario_angle": svc.get("scenario_angle", svc["short_description"]),
        "related_pages": related_pages,
        "owner_name": owner_name or business.get("owner_name", "our founder"),
        "years_experience": years_experience or 10,
        "slogan": slogan or "",
    }, label=f"scenario:{svc['slug']}")

    if raw:
        try:
            content = enforce_seo_limits(parse_json(raw))
            valid_slugs = {s["slug"] for s in services}
            content = _sanitize_links(content, valid_slugs)
        except json.JSONDecodeError:
            log_lines.append(f"  WARNING: Failed to parse JSON for scenario {svc['name']}, using fallback")
            raw = None

    if not raw:
        content = {
            "seo": {
                "title": f"{svc['name']} in {city}, {bstate} | {business['name']}",
                "description": svc["short_description"],
                "keywords": svc.get("keywords", []),
                "canonical": f"/services/{svc['slug']}",
            },
            "hero": {
                "headline": f"{svc['name']} in {city}",
                "subheadline": svc["short_description"],
            },
            "checklist": [],
            "sections": [{"heading": "How We Help", "body": svc["short_description"]}],
            "faqs": [],
            "reviews": [],
            "schema": {"serviceType": svc["name"], "description": svc["short_description"]},
        }

    # Extract embedded FAQs and reviews from the single response
    svc_faqs = content.pop("faqs", [])
    if not isinstance(svc_faqs, list):
        svc_faqs = []
    svc_reviews = content.pop("reviews", [])
    if not isinstance(svc_reviews, list):
        svc_reviews = []

    # Cross-links to 3 related services (affinity-based)
    related_for_links = _build_related_pages(svc["slug"], services, max_service_links=3, max_static_links=0)
    cross_links = []
    for line in related_for_links.split("\n"):
        if line.startswith("- ") and ": /services/" in line:
            parts = line[2:].split(": /services/")
            if len(parts) == 2:
                cross_links.append({"href": f"/services/{parts[1]}", "label": parts[0]})

    return {
        "service_data": {
            "slug": svc["slug"],
            "name": svc["name"],
            "short_description": svc["short_description"],
            "featured": svc.get("featured", False),
            "tier": "scenario",
            "buyer_segment": svc.get("buyer_segment", ""),
            "scenario_angle": svc.get("scenario_angle", ""),
            "checklist": content.get("checklist", []),
            "solutions": content.get("solutions", []),
            "seo": content.get("seo", {}),
            "hero": content.get("hero", {}),
            "sections": content.get("sections", []),
            "images": {
                "feature": "",
                "gallery": [],
            },
            "cross_links": cross_links,
            "faqs": svc_faqs,
            "reviews": svc_reviews,
            "schema": content.get("schema", {}),
        },
        "log": log_lines,
        "svc_index": svc_index,
    }


def _generate_one_service(
    llm,
    llm_small,
    svc: dict,
    svc_index: int,
    business: dict,
    city: str,
    bstate: str,
    region: str,
    vertical_name: str,
    local_details: str,
    tone: str,
    seo_guidelines: str,
    services: list[dict],
    image_pool_size: int,
    image_pattern: str = "",  # DEPRECATED — unused, kept for back-compat
    img_start: int = 0,
    manifest: list[dict] | None = None,
    owner_name: str = "",
    years_experience: int = 0,
    slogan: str = "",
) -> dict:
    """Generate all content for a single service (page + FAQs + reviews)."""
    if manifest is None:
        manifest = []
    log_lines: list[str] = []
    tier = svc.get("tier", "base")
    log_lines.append(f"Generating service: {svc['name']} [tier={tier}]")

    # ── SCENARIO TIER: single LLM call, no images ────────────────────
    if tier == "scenario":
        return _generate_scenario_service(
            llm, llm_small, svc, svc_index, business, city, bstate, region,
            vertical_name, local_details, tone, seo_guidelines, services, log_lines,
            owner_name=owner_name, years_experience=years_experience, slogan=slogan,
        )

    # ── BASE TIER: standard 3-call generation ─────────────────────────

    related_pages = _build_related_pages(svc["slug"], services)

    # ── Service page content ──────────────────────────────────────────
    chain = SERVICE_PAGE_PROMPT | llm
    raw = safe_invoke(chain, {
        "tone": tone,
        "seo_guidelines": seo_guidelines,
        "business_name": business["name"],
        "city": city,
        "state": bstate,
        "region": region,
        "service_name": svc["name"],
        "service_description": svc["short_description"],
        "content_guidelines": svc.get("content_guidelines", ""),
        "keywords": ", ".join(svc.get("keywords", [])),
        "local_details": local_details,
        "service_slug": svc["slug"],
        "related_pages": related_pages,
        "owner_name": owner_name or business.get("owner_name", "our founder"),
        "years_experience": years_experience or 10,
        "slogan": slogan or "",
    }, label=f"service-page:{svc['slug']}")

    if raw:
        try:
            content = enforce_seo_limits(parse_json(raw))
            valid_slugs = {s["slug"] for s in services}
            content = _sanitize_links(content, valid_slugs)
        except json.JSONDecodeError:
            log_lines.append(f"  WARNING: Failed to parse JSON for {svc['name']}, using fallback")
            raw = None

    if not raw:
        content = {
            "seo": {
                "title": f"{svc['name']} in {city}, {bstate} | {business['name']}",
                "description": svc["short_description"],
                "keywords": svc.get("keywords", []),
                "canonical": f"/services/{svc['slug']}",
            },
            "hero": {
                "headline": f"{svc['name']} in {city}",
                "subheadline": svc["short_description"],
            },
            "sections": [{"heading": "Our Service", "body": svc["short_description"]}],
            "schema": {"serviceType": svc["name"], "description": svc["short_description"]},
        }

    # ── Assign images: prefer slug-matched svc-{slug}.jpg, fall back to index ─
    svc_slug = svc.get("slug", "")
    # Build slug-keyed lookup from manifest
    manifest_by_slug: dict[str, dict] = {
        e["slug"]: e for e in manifest if e.get("slug")
    }
    gallery_images = []
    slug_entry = manifest_by_slug.get(svc_slug)
    if slug_entry:
        # Use the dedicated svc-{slug}.jpg as the primary image (twice for gallery)
        img_src = f"/ev-images/{slug_entry['filename']}"
        for img_i in range(2):
            caption = _build_caption(slug_entry, svc["name"], city, region, img_i)
            alt = _build_alt(slug_entry, svc["name"], city, bstate, img_i)
            gallery_images.append({"src": img_src, "caption": caption, "alt": alt})
    else:
        # Fallback: sequential index from manifest or generic filename
        for img_i in range(min(2, max(0, image_pool_size - img_start))):
            idx = img_start + img_i
            if idx < len(manifest):
                entry = manifest[idx]
            else:
                entry = {"filename": f"svc-{svc_slug}.jpg", "scene": "garage", "property_type": "residence"}
            img_src = f"/ev-images/{entry['filename']}"
            caption = _build_caption(entry, svc["name"], city, region, idx)
            alt = _build_alt(entry, svc["name"], city, bstate, idx)
            gallery_images.append({
                "src": img_src,
                "caption": caption,
                "alt": alt,
            })

    # ── Cross-links to 3 related services (affinity-based) ─────────────
    related_for_links = _build_related_pages(svc["slug"], services, max_service_links=3, max_static_links=0)
    cross_links = []
    for line in related_for_links.split("\n"):
        if line.startswith("- ") and ": /services/" in line:
            parts = line[2:].split(": /services/")
            if len(parts) == 2:
                cross_links.append({"href": f"/services/{parts[1]}", "label": parts[0]})

    # ── Per-service FAQs (6 questions) ────────────────────────────────
    time.sleep(2)
    log_lines.append(f"  Generating FAQs for {svc['name']}")
    svc_faq_chain = SERVICE_FAQ_PROMPT | llm_small
    svc_faq_raw = safe_invoke(svc_faq_chain, {
        "tone": tone,
        "business_name": business["name"],
        "city": city,
        "state": bstate,
        "service_name": svc["name"],
        "service_description": svc["short_description"],
        "vertical_name": vertical_name,
        "local_details": local_details,
    }, label=f"service-faq:{svc['slug']}")

    if svc_faq_raw:
        try:
            svc_faqs = parse_json_list(svc_faq_raw)
            if not svc_faqs:
                log_lines.append(f"    ⚠️ FAQs empty after parse. Raw ({len(svc_faq_raw)} chars): {svc_faq_raw[:200]}")
        except json.JSONDecodeError:
            log_lines.append(f"    ⚠️ FAQs JSON decode failed. Raw: {svc_faq_raw[:200]}")
            svc_faqs = []
    else:
        svc_faqs = []

    # ── Per-service reviews (3 reviews) ───────────────────────────────
    time.sleep(2)
    log_lines.append(f"  Generating reviews for {svc['name']}")
    svc_reviews_chain = SERVICE_REVIEWS_PROMPT | llm_small
    svc_reviews_raw = safe_invoke(svc_reviews_chain, {
        "tone": tone,
        "region": region,
        "business_name": business["name"],
        "city": city,
        "state": bstate,
        "service_name": svc["name"],
        "service_description": svc["short_description"],
        "service_slug": svc["slug"],
    }, label=f"service-reviews:{svc['slug']}")

    if svc_reviews_raw:
        try:
            svc_reviews = parse_json_list(svc_reviews_raw)
            if not svc_reviews:
                log_lines.append(f"    ⚠️ Reviews empty after parse. Raw ({len(svc_reviews_raw)} chars): {svc_reviews_raw[:200]}")
        except json.JSONDecodeError:
            log_lines.append(f"    ⚠️ Reviews JSON decode failed. Raw: {svc_reviews_raw[:200]}")
            svc_reviews = []
    else:
        svc_reviews = []

    return {
        "service_data": {
            "slug": svc["slug"],
            "name": svc["name"],
            "short_description": svc["short_description"],
            "featured": svc.get("featured", False),
            "seo": {
                **content.get("seo", {}),
                # Always hard-set canonical and noindex — never rely on LLM
                "canonical": f"/services/{svc['slug']}",
                "noindex": False,
            },
            "hero": content.get("hero", {}),
            "sections": content.get("sections", []),
            "solutions": content.get("solutions", []),
            "images": {
                "feature": gallery_images[0]["src"] if gallery_images else "",
                "gallery": gallery_images,
            },
            "cross_links": cross_links,
            "faqs": svc_faqs,
            "reviews": svc_reviews,
            "schema": content.get("schema", {}),
        },
        "log": log_lines,
        "svc_index": svc_index,
    }


def generate_all_services(
    llm,
    llm_small,
    services: list[dict],
    business: dict,
    city: str,
    bstate: str,
    region: str,
    vertical_name: str,
    local_details: str,
    tone: str,
    seo_guidelines: str,
    image_pool_size: int,
    image_pattern: str = "",  # DEPRECATED — kept for back-compat, unused
    site_slug: str = "",
    max_workers: int = 1,
    owner_name: str = "",
    years_experience: int = 0,
    slogan: str = "",
) -> tuple[list[dict], list[str], int]:
    """Generate content for all services in parallel.

    Returns:
        (generated_services, log_lines, next_image_index)
    """
    log: list[str] = []
    images_per_service = 2  # EV sites: 2 images per service (fewer than water damage)

    # Load image manifest so captions match actual generated images
    manifest = _load_image_manifest(site_slug) if site_slug else []
    if manifest:
        log.append(f"📋 Loaded image manifest ({len(manifest)} entries) for caption matching")

    # Prepare tasks with pre-computed image start indices
    tasks = []
    base_img_idx = 0
    for idx, svc in enumerate(services):
        tier = svc.get("tier", "base")
        if tier == "scenario":
            tasks.append((idx, svc, -1))  # No images for scenario
        else:
            tasks.append((idx, svc, base_img_idx))
            base_img_idx += images_per_service

    # Execute in parallel
    results: dict[int, dict] = {}

    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {}
        for i, (svc_index, svc, img_start) in enumerate(tasks):
            future = executor.submit(
                _generate_one_service,
                llm, llm_small, svc, svc_index,
                business, city, bstate, region, vertical_name,
                local_details, tone, seo_guidelines, services,
                image_pool_size, image_pattern, img_start,
                manifest,
                owner_name, years_experience, slogan,
            )
            futures[future] = svc_index
            if i < len(tasks) - 1:
                time.sleep(2)

        for future in as_completed(futures):
            svc_index = futures[future]
            try:
                result = future.result()
                results[result["svc_index"]] = result
            except Exception as e:
                log.append(f"  ❌ Service generation failed for index {svc_index}: {e}")

    # Reassemble in original order
    generated_services = []
    for idx in range(len(services)):
        if idx in results:
            generated_services.append(results[idx]["service_data"])
            log.extend(results[idx]["log"])
        else:
            log.append(f"  ⚠️ Missing service at index {idx}")

    # Next image index = only base-tier service images consumed
    base_count = sum(1 for s in services if s.get("tier", "base") == "base")
    next_img_idx = base_count * images_per_service

    log.append(f"Generated {len(generated_services)} service pages (parallel, {max_workers} workers)")
    scenario_count = sum(1 for s in services if s.get("tier") == "scenario")
    if scenario_count:
        log.append(f"  → {base_count} base + {scenario_count} scenario services")

    return generated_services, log, next_img_idx
