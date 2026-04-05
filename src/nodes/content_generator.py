"""
Node 2 — Content Generator (LLM)

Uses OpenAI to generate ALL page content for a site.
Produces a complete siteConfig dict ready to be serialized to TypeScript.

Features:
  - Content caching: saves generated_site_config.json to input/content-cache/
  - Parallel service generation via ThreadPoolExecutor
  - Structured JSON output (response_format: json_object)

This module orchestrates sub-modules:
  - prompts.py          — All ChatPromptTemplate definitions
  - content_helpers.py  — LLM setup, JSON parsing, SEO limits, page generators
  - service_content.py  — Parallel service page + FAQ + review generation
  - page_content.py     — Static pages, blog, navigation, testimonials, team
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from src.state import GraphState
from src.city_slogans import get_slogan_for_site

from src.nodes.content_helpers import (
    get_llm,
    get_llm_mini,
    enforce_seo_limits,
    generate_trust_indicators,
    safe_invoke,
)
from src.nodes.service_content import generate_all_services
from src.nodes.page_content import (
    generate_static_pages,
    generate_faqs,
    generate_blog_posts,
    generate_navigation,
    generate_testimonials_and_team,
)


# ─────────────────────────────────────────────────────────────────────
# Content caching
# ─────────────────────────────────────────────────────────────────────

CACHE_DIR = Path("input") / "content-cache"


# ─────────────────────────────────────────────────────────────────────
# Certification bar badges (EV vertical)
# ─────────────────────────────────────────────────────────────────────

_EV_CHARGER_CERTS = [
    {"name": "EVITP Certified", "logo": "/certifications/evitp.webp", "alt": "EVITP Certified Electrician"},
    {"name": "Tesla Certified", "logo": "/certifications/tesla.svg", "alt": "Tesla Certified Installer"},
    {"name": "Qmerit Partner", "logo": "/certifications/qmerit.svg", "alt": "Qmerit Certified Network Partner"},
    {"name": "MN Licensed", "logo": "/certifications/mn-licensed.webp", "alt": "Minnesota Licensed Electrician"},
    {"name": "NFPA 70", "logo": "/certifications/nfpa.webp", "alt": "NFPA 70 NEC Compliant"},
    {"name": "BBB A+ Rated", "logo": "/certifications/bbb.webp", "alt": "Better Business Bureau A+ Rating"},
    {"name": "Insured", "logo": "/certifications/certification.webp", "alt": "Fully Licensed and Insured"},
]


def _build_certifications_bar(merged: dict) -> list[dict]:
    """Return the EV certification badge list."""
    return _EV_CHARGER_CERTS


def _cache_key(merged: dict) -> str:
    """Compute a deterministic hash of inputs that affect content generation.

    NOTE: phone and email are excluded because they don't affect LLM-generated
    content structure — they're injected at template assembly time.  This
    prevents cache invalidation when the phone provisioner assigns a new number.
    """
    biz = merged.get("business", {})
    # Exclude volatile fields that don't change content structure
    biz_stable = {k: v for k, v in biz.items() if k not in ("phone", "email")}
    key_data = json.dumps({
        "site_slug": merged.get("site_slug", ""),
        "business": biz_stable,
        "services": [
            {"slug": s["slug"], "name": s["name"], "short_description": s.get("short_description", "")}
            for s in merged.get("services", [])
        ],
        "vertical_name": merged.get("vertical_name", ""),
        "service_area": merged.get("service_area", {}),
        "seo": merged.get("seo", {}),
        "image_count": merged.get("images", {}).get("image_count", 0),
    }, sort_keys=True)
    return hashlib.sha256(key_data.encode()).hexdigest()[:16]


def _load_cached_content(site_slug: str, expected_hash: str) -> dict | None:
    """Load cached content if it exists.

    Content is considered FINAL — if a cache file exists it is always used
    regardless of hash.  The hash is still stored so we can detect drift, but
    it never triggers a regeneration.  To force a regeneration for a site,
    delete its cache file manually.
    """
    cache_file = CACHE_DIR / f"{site_slug}.json"
    if not cache_file.exists():
        return None
    try:
        with open(cache_file) as f:
            cached = json.load(f)
        site_config = cached.get("site_config")
        if site_config is None:
            return None
        # Warn if hash drifted (inputs changed) but still use the cache
        stored_hash = cached.get("_cache_hash", "")
        if stored_hash and stored_hash != expected_hash:
            import sys
            print(
                f"⚠️  Cache hash mismatch for {site_slug} "
                f"(stored={stored_hash}, current={expected_hash}) — "
                "using cached content anyway (content is final). "
                "Delete the cache file to force regeneration.",
                file=sys.stderr,
            )
        return site_config
    except (json.JSONDecodeError, KeyError):
        return None


def _save_cached_content(site_slug: str, cache_hash: str, site_config: dict) -> None:
    """Save generated content to cache."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = CACHE_DIR / f"{site_slug}.json"
    with open(cache_file, "w") as f:
        json.dump({"_cache_hash": cache_hash, "site_config": site_config}, f, indent=2)


def _merge_extra_posts(site_slug: str, site_config: dict, log: list[str]) -> None:
    """Merge manually-added blog posts from the cache file's _extra_posts key.

    To add a blog post to a site without regenerating content:
      1. Open input/content-cache/{slug}.json
      2. Add an "_extra_posts" list at the top level (sibling of "site_config")
      3. Each entry is a standard blog post object (slug, title, date, excerpt, seo, sections)
      4. Re-run the pipeline — posts are merged in automatically, no OpenAI call made

    Existing LLM-generated posts are never removed or modified.
    """
    cache_file = CACHE_DIR / f"{site_slug}.json"
    if not cache_file.exists():
        return
    try:
        with open(cache_file) as f:
            raw = json.load(f)
        extra_posts: list[dict] = raw.get("_extra_posts", [])
        if not extra_posts:
            return
        existing_slugs = {p["slug"] for p in site_config.get("blog", {}).get("posts", [])}
        added = 0
        for post in extra_posts:
            if post.get("slug") and post["slug"] not in existing_slugs:
                site_config.setdefault("blog", {}).setdefault("posts", []).append(post)
                existing_slugs.add(post["slug"])
                added += 1
        if added:
            log.append(f"📝 Merged {added} extra blog post(s) from _extra_posts")
    except (json.JSONDecodeError, KeyError, IOError):
        pass


def content_generator(state: GraphState) -> GraphState:
    """Generate all site content via LLM."""

    merged = state["merged_config"]
    log: list[str] = []

    business = merged["business"]
    city = business["address"]["city"]
    bstate = business["address"]["state"]
    region = merged["service_area"]["region_name"]
    site_slug = merged.get("site_slug", "unknown")

    # ── Check content cache ───────────────────────────────────────────
    ch = _cache_key(merged)
    cached = _load_cached_content(site_slug, ch)
    if cached is not None:
        log.append(f"📦 Using cached content for {site_slug} (hash={ch})")
        # Patch in current phone/email (may have changed since caching)
        if "business" in cached:
            cached["business"]["phone"] = business.get("phone", cached["business"].get("phone", ""))
            cached["business"]["email"] = business.get("email", cached["business"].get("email", ""))
        # Merge in any manually-added extra blog posts (_extra_posts key in cache file)
        _merge_extra_posts(site_slug, cached, log)
        return {
            **state,
            "generated_site_config": cached,
            "content_generation_log": log,
            "current_milestone": "content_review",
            "milestone_approved": False,
        }

    log.append(f"🔄 No cache hit for {site_slug} (hash={ch}), generating fresh content")
    llm = get_llm(max_tokens=8_192)          # Full page content — needs room
    llm_small = get_llm_mini(max_tokens=4_096)  # FAQs, reviews, team, nav (gpt-4o-mini)
    local_details = merged["service_area"]["local_details"]
    tone = merged.get("content_tone", "Professional, knowledgeable, locally rooted.")
    seo_guidelines = merged.get("seo_guidelines", "")
    services = merged["services"]
    vertical_name = merged.get("vertical_name", "")

    # Common context
    team_info = json.dumps(merged["team"], indent=2)
    services_list = ", ".join(s["name"] for s in services)

    image_pool_size = merged["images"].get("image_count", 0)
    image_pattern = merged["images"].get("naming_pattern", "image-{nn}.jpg")

    # ── Pre-compute per-site CTA label (seeded for consistency) ───────
    import random as _random
    CTA_LABEL_POOL = [
        "Request a Free Estimate",
        "Get Your Free Quote",
        "Schedule Your Free Consultation",
        "Get a Free Assessment",
        "Book Your Free Site Visit",
        "Claim Your Free Estimate",
        "Start Your Free Evaluation",
        "Get Your Free Estimate Today",
    ]
    _cta_rng = _random.Random(merged.get("variation_seed", 42))
    cta_label = _cta_rng.choice(CTA_LABEL_POOL)
    log.append(f"CTA label for site: \"{cta_label}\"")

    # ── 1. Generate service pages (parallel) ──────────────────────────
    generated_services, svc_log, next_img_idx = generate_all_services(
        llm=llm,
        llm_small=llm_small,
        services=services,
        business=business,
        city=city,
        bstate=bstate,
        region=region,
        vertical_name=vertical_name,
        local_details=local_details,
        tone=tone,
        seo_guidelines=seo_guidelines,
        image_pool_size=image_pool_size,
        image_pattern=image_pattern,
        site_slug=site_slug,
        max_workers=1,
    )
    log.extend(svc_log)

    # ── 2. Generate static pages ──────────────────────────────────────
    generated_pages, pages_log = generate_static_pages(
        llm=llm,
        merged=merged,
        business=business,
        city=city,
        bstate=bstate,
        region=region,
        vertical_name=vertical_name,
        team_info=team_info,
        services_list=services_list,
        local_details=local_details,
        tone=tone,
        seo_guidelines=seo_guidelines,
        image_pool_size=image_pool_size,
        image_pattern=image_pattern,
        img_idx=next_img_idx,
        cta_label=cta_label,
        llm_small=llm_small,
    )
    log.extend(pages_log)

    # ── 3. Generate FAQs ──────────────────────────────────────────────
    faq_page, faq_log = generate_faqs(
        llm_small, merged, business, city, bstate, vertical_name, services_list, tone,
    )
    generated_pages["faq"] = faq_page
    log.extend(faq_log)

    # ── 4. Generate blog posts ────────────────────────────────────────
    generated_posts, blog_log = generate_blog_posts(
        llm, merged, business, city, bstate, vertical_name, local_details, tone,
    )
    log.extend(blog_log)

    # ── 5. Generate navigation ────────────────────────────────────────
    navigation, nav_log = generate_navigation(llm_small, business, services)
    log.extend(nav_log)

    # ── 6. Generate testimonials & team ───────────────────────────────
    all_testimonials, all_team, tt_log = generate_testimonials_and_team(
        llm_small, merged, business, city, bstate, region,
        services_list, vertical_name, tone,
    )
    log.extend(tt_log)

    # ── 7. Trust indicators ───────────────────────────────────────────
    trust_indicators = generate_trust_indicators(business, merged)

    # ── 8. Certification bar badges ───────────────────────────────────
    certifications_bar = _build_certifications_bar(merged)
    log.append(f"Added {len(certifications_bar)} certification badges")

    # ── Assemble complete siteConfig ──────────────────────────────────
    address = business["address"]
    full_address = f"{address['street']}, {address['city']}, {address['state']} {address['zip']}"

    slogan_data = get_slogan_for_site(merged["site_slug"])
    slogan_story = generated_pages.get("about", {}).get("slogan_story", "")

    # ── Resolve brand color for favicon / meta ────────────────────────
    from src.color_themes import get_theme_for_site
    theme = get_theme_for_site(merged["site_slug"])
    brand_color = theme["primary"]["700"]           # dominant dark shade
    brand_color_light = theme["primary"]["100"]     # light tint for text-on-dark

    site_config_data: dict[str, Any] = {
        "business": {
            **business,
            "address": {**address, "full": full_address},
            "slogan": slogan_data["slogan"],
            "slogan_story": slogan_story,
        },
        "brandColor": brand_color,
        "brandColorLight": brand_color_light,
        "ctaLabel": cta_label,
        "seo": {
            "siteUrl": merged["seo"]["site_url"],
            "defaultKeywords": merged["seo"]["default_keywords"],
            "ogImage": merged["seo"].get("og_image", "/og-image.png"),
        },
        "navigation": navigation,
        "services": generated_services,
        "pages": generated_pages,
        "blog": {"posts": generated_posts},
        "testimonials": all_testimonials,
        "team": all_team,
        "service_area": merged["service_area"],
        "trust_indicators": trust_indicators,
        "certifications_bar": certifications_bar,
    }

    # Final pass: enforce SEO limits on the entire assembled config
    enforce_seo_limits(site_config_data)

    # ── Save to content cache ─────────────────────────────────────────
    _save_cached_content(site_slug, ch, site_config_data)
    log.append(f"💾 Content cached for {site_slug} (hash={ch})")

    log.append("Content generation complete!")

    return {
        **state,
        "generated_site_config": site_config_data,
        "content_generation_log": log,
        "current_milestone": "content_review",
        "milestone_approved": False,
    }
