"""
Static page, blog, navigation, testimonial, and team content generation.

Extracted from content_generator.py for maintainability.
"""

from __future__ import annotations

import json
from typing import Any

from src.nodes.prompts import (
    FAQ_PROMPT,
    BLOG_POST_PROMPT,
    NAVIGATION_PROMPT,
)
from src.nodes.content_helpers import (
    parse_json,
    parse_json_list,
    enforce_seo_limits,
    generate_page,
    generate_simple_page,
    generate_legal_page,
    generate_fallback_navigation,
    generate_extra_testimonials,
    generate_extra_team,
    generate_trust_indicators,
    safe_invoke,
)
from src.city_slogans import get_slogan_for_site


# Map of page_name → canonical path.  Used to guarantee every generated page
# has a correct canonical URL even if the LLM omits it.
_PAGE_CANONICALS: dict[str, str] = {
    "home": "/",
    "about": "/about",
    "process": "/process",
    "reviews": "/reviews",
    "contact": "/contact",
    "why_choose_us": "/why-choose-us",
    "service area": "/service-area",
    "service_area": "/service-area",
    "rebates_incentives": "/rebates-incentives",
    "licenses_certifications": "/licenses-certifications",
    "services_index": "/services",
    "faq": "/faq",
    "privacy_policy": "/privacy-policy",
    "terms_of_use": "/terms-of-use",
}


def _inject_canonical(page_data: dict, page_name: str) -> dict:
    """Ensure ``page_data["seo"]["canonical"]`` is set to the correct path.

    Does NOT overwrite an existing non-empty canonical — it only fills gaps.
    """
    canonical = _PAGE_CANONICALS.get(page_name)
    if canonical is None:
        return page_data
    page_data.setdefault("seo", {})
    if not page_data["seo"].get("canonical"):
        page_data["seo"]["canonical"] = canonical
    return page_data


def generate_static_pages(
    llm,
    merged: dict,
    business: dict,
    city: str,
    bstate: str,
    region: str,
    vertical_name: str,
    team_info: str,
    services_list: str,
    local_details: str,
    tone: str,
    seo_guidelines: str,
    image_pool_size: int,
    image_pattern: str = "",  # DEPRECATED — kept for back-compat, unused
    img_idx: int = 0,
    cta_label: str = "Get a Free Estimate",
    llm_small=None,
) -> tuple[dict[str, Any], list[str]]:
    """Generate all static pages.

    Returns:
        (generated_pages, log_lines)
    """
    if llm_small is None:
        llm_small = llm
    log: list[str] = []
    pages_spec = merged.get("pages_spec", {})
    generated_pages: dict[str, Any] = {}

    # Home page
    log.append("Generating home page")
    home_result = generate_page(
        llm, "home", pages_spec.get("home", {}),
        business, city, bstate, region, vertical_name,
        team_info, services_list, local_details, tone, seo_guidelines,
        merged.get("founded_year", business.get("founded_year", 2020)),
        extra=f"""Return JSON:
{{
  "seo": {{"title": "string", "description": "string", "keywords": ["..."]}},
  "hero": {{
    "headline": "string (powerful, local)",
    "subheadline": "string",
    "primaryCTA": {{"label": "{cta_label}", "href": "/contact"}},
    "secondaryCTA": {{"label": "Call Now", "href": "tel:{business['phone'].replace(' ', '').replace('(', '').replace(')', '').replace('-', '')}"}}
  }},
  "sections": {{
    "services_overview": {{"heading": "Our Services", "body": "string"}},
    "why_choose_us": {{"heading": "Why Choose Us", "body": "string"}}
  }}
}}""",
    )

    # Build home gallery from dedicated home images (after all service images)
    from src.nodes.service_content import _load_image_manifest
    site_slug = merged["site_slug"]
    manifest = _load_image_manifest(site_slug)

    _HOME_TEMPLATES = [
        "Level 2 {vertical} in {scene} — {property} in {city}, {region}",
        "Professional {vertical} — {scene}, {property}, {city}",
        "EV charger installation in {scene} — {city} community",
        "Expert {vertical} — {scene}, {property} in {city}",
        "Residential {vertical} — {scene}, {city} {property}",
        "{vertical} project completed — {scene}, {property} in {city}",
    ]

    home_gallery = []
    for i in range(min(4, max(0, image_pool_size - img_idx))):
        abs_idx = img_idx + i

        if abs_idx < len(manifest):
            entry = manifest[abs_idx]
            scene = entry.get("scene", "garage")
            prop = entry.get("property_type", "residence")
            fname = entry.get("filename", f"image-{abs_idx:02d}.jpg")
        else:
            scene = "garage"
            prop = "residence"
            fname = f"image-{abs_idx:02d}.jpg"
        img_src = f"/ev-images/{fname}"

        caption = _HOME_TEMPLATES[i % len(_HOME_TEMPLATES)].format(
            scene=scene, property=prop, city=city,
            region=region, vertical=vertical_name.lower(),
        )
        home_gallery.append({
            "src": img_src,
            "caption": caption,
            "alt": f"{business['name']} EV charger installation in {city} {scene}",
        })

    generated_pages["home"] = _inject_canonical({**home_result, "gallery_images": home_gallery}, "home")

    # About page
    log.append("Generating about page")
    slogan_data = get_slogan_for_site(site_slug)
    slogan_text = slogan_data["slogan"]

    about_result = generate_page(
        llm, "about", pages_spec.get("about", {}),
        business, city, bstate, region, vertical_name,
        team_info, services_list, local_details, tone, seo_guidelines,
        business.get("founded_year", 2020),
        extra=f"""The company slogan is: \"{slogan_text}\"
Weave this slogan into the story naturally.

Return JSON:
{{
  "seo": {{"title": "string", "description": "string", "keywords": ["..."]}},
  "hero": {{"headline": "string", "subheadline": "string"}},
  "slogan_story": "A 2-3 sentence story behind the slogan — what inspired it, why it matters to the team, make it personal and emotional.",
  "sections": [
    {{"heading": "Our Story", "body": "string (founding story, local roots)"}},
    {{"heading": "Our Mission", "body": "string"}},
    {{"heading": "Why Local Matters", "body": "string (local expertise)"}},
    {{"heading": "Certifications & Training", "body": "string (EVITP, Tesla cert, MN license)"}}
  ]
}}""",
    )
    about_result["show_team"] = True
    if "sections" not in about_result:
        about_result["sections"] = []
    if "slogan_story" not in about_result:
        about_result["slogan_story"] = ""
    generated_pages["about"] = _inject_canonical(about_result, "about")

    # Process page
    log.append("Generating process page")
    process_result = generate_page(
        llm, "process", pages_spec.get("process", {}),
        business, city, bstate, region, vertical_name,
        team_info, services_list, local_details, tone, seo_guidelines,
        business.get("founded_year", 2020),
        extra=f"""Return JSON:
{{
  "seo": {{"title": "string", "description": "string", "keywords": ["..."]}},
  "hero": {{"headline": "string", "subheadline": "string"}},
  "steps": [
    {{"title": "string", "description": "string"}},
    ... (5-7 steps covering site assessment, permit, installation, inspection, activation)
  ]
}}""",
    )
    generated_pages["process"] = _inject_canonical(process_result, "process")

    # Reviews page
    log.append("Generating reviews page")
    generated_pages["reviews"] = _inject_canonical(generate_simple_page(
        llm_small, "reviews", pages_spec.get("reviews", {}),
        business, city, bstate, region, vertical_name, tone, seo_guidelines,
    ), "reviews")

    # Contact page
    log.append("Generating contact page")
    generated_pages["contact"] = _inject_canonical(generate_simple_page(
        llm_small, "contact", pages_spec.get("contact", {}),
        business, city, bstate, region, vertical_name, tone, seo_guidelines,
    ), "contact")

    # Why Choose Us page
    log.append("Generating why-choose-us page")
    wcu_result = generate_page(
        llm, "why_choose_us", pages_spec.get("why_choose_us", {}),
        business, city, bstate, region, vertical_name,
        team_info, services_list, local_details, tone, seo_guidelines,
        business.get("founded_year", 2020),
        extra=f"""Return JSON:
{{
  "seo": {{"title": "string", "description": "string", "keywords": ["..."]}},
  "hero": {{"headline": "string", "subheadline": "string"}},
  "differentiators": [
    {{"title": "string", "description": "string", "icon": "emoji"}},
    ... (5-6 differentiators: EVITP cert, local expertise, permit included, rebate assistance, warranty, same-week scheduling)
  ]
}}""",
    )
    generated_pages["why_choose_us"] = _inject_canonical(wcu_result, "why_choose_us")

    # Service Area page
    log.append("Generating service area page")
    generated_pages["service_area"] = _inject_canonical(generate_simple_page(
        llm_small, "service area", pages_spec.get("service_area", {}),
        business, city, bstate, region, vertical_name, tone, seo_guidelines,
    ), "service_area")

    # Rebates & Incentives page (EV-specific — high-value conversion page)
    log.append("Generating rebates & incentives page")
    local_utility = merged.get("local_details", {}).get("utility_provider", "Xcel Energy")
    generated_pages["rebates_incentives"] = _inject_canonical(generate_page(
        llm, "rebates_incentives", pages_spec.get("rebates_incentives", {}),
        business, city, bstate, region, vertical_name,
        team_info, services_list, local_details, tone, seo_guidelines,
        business.get("founded_year", 2020),
        extra=f"""Return JSON:
{{
  "seo": {{"title": "string", "description": "string", "keywords": ["..."]}},
  "hero": {{"headline": "string", "subheadline": "string"}},
  "sections": [
    {{"heading": "Federal Tax Credit (30% — Up to $1,000)", "body": "string (IRS Form 8911, Section 30C)"}},
    {{"heading": "{local_utility} Rebates", "body": "string (utility rebate programs for {city})"}},
    {{"heading": "Minnesota State Programs", "body": "string (MN state EV incentives)"}},
    {{"heading": "How to Claim Your Rebate", "body": "string (step-by-step)"}}
  ]
}}""",
    ), "rebates_incentives")

    # Licenses & Certifications page
    log.append("Generating licenses page")
    licenses_result = generate_page(
        llm, "licenses_certifications", pages_spec.get("licenses_certifications", {}),
        business, city, bstate, region, vertical_name,
        team_info, services_list, local_details, tone, seo_guidelines,
        business.get("founded_year", 2020),
        extra=f"""Return JSON:
{{
  "seo": {{"title": "string", "description": "string", "keywords": ["..."]}},
  "hero": {{"headline": "string", "subheadline": "string"}},
  "certifications": [
    {{"name": "string", "issuer": "string", "description": "string"}},
    ... (4-6 certifications: EVITP, Tesla Certified, Qmerit, MN Master Electrician License, NFPA 70, BBB)
  ]
}}""",
    )
    generated_pages["licenses_certifications"] = _inject_canonical(licenses_result, "licenses_certifications")

    # Services index page
    generated_pages["services_index"] = {
        "seo": {
            "title": f"{vertical_name} Services in {city}, MN",
            "description": (
                f"Browse all {vertical_name.lower()} services offered in {city} and the "
                f"{region}. EVITP-certified electricians, permits included, rebate guidance, "
                f"same-week scheduling."
            ),
            "keywords": [
                f"{vertical_name.lower()} {city}",
                f"ev charger installation services {city}",
                f"level 2 charger installation {city}",
                f"ev charging services {region}",
                "EVITP certified electrician",
                "home EV charger installation Minnesota",
            ],
            "canonical": "/services",
        },
        "hero": {
            "headline": f"Our {vertical_name} Services",
            "subheadline": f"Comprehensive {vertical_name.lower()} solutions for {city} and {region} properties.",
        },
    }

    # Legal pages (generated without LLM for consistency)
    log.append("Generating legal pages")
    generated_pages["privacy_policy"] = _inject_canonical(generate_legal_page("privacy_policy", business), "privacy_policy")
    generated_pages["terms_of_use"] = _inject_canonical(generate_legal_page("terms_of_use", business), "terms_of_use")

    return generated_pages, log


def generate_faqs(
    llm, merged: dict, business: dict,
    city: str, bstate: str, vertical_name: str,
    services_list: str, tone: str,
) -> tuple[dict, list[str]]:
    """Generate FAQ page content."""
    log: list[str] = ["Generating FAQs"]
    region = merged["service_area"]["region_name"]

    faq_chain = FAQ_PROMPT | llm
    faq_raw = safe_invoke(faq_chain, {
        "tone": tone,
        "business_name": business["name"],
        "city": city,
        "state": bstate,
        "vertical_name": vertical_name,
        "seeded_faqs": json.dumps(merged.get("faqs_seed", []), indent=2),
        "services_list": services_list,
    }, label="global-faq")

    if faq_raw:
        try:
            faqs = parse_json_list(faq_raw)
            if not faqs:
                log.append(f"  ⚠️ Global FAQs empty after parse. Raw ({len(faq_raw)} chars): {faq_raw[:200]}")
        except json.JSONDecodeError:
            log.append(f"  ⚠️ Global FAQs JSON decode failed. Raw: {faq_raw[:200]}")
            faqs = [
                {"question": faq["question"], "answer": faq.get("answer_guidance", "")}
                for faq in merged.get("faqs_seed", [])
            ]
    else:
        faqs = [
            {"question": faq["question"], "answer": faq.get("answer_guidance", "")}
            for faq in merged.get("faqs_seed", [])
        ]

    faq_page = {
        "seo": {
            "title": f"EV Charger Installation FAQ — {city}, MN",
            "description": (
                f"Answers to the most common EV charger installation questions in {city}. "
                f"Costs, permits, rebates, panel requirements, EVITP certification, and more."
            ),
            "keywords": [
                f"ev charger installation FAQ {city}",
                f"ev charger questions {city}",
                "EV charger installation cost Minnesota",
                "level 2 charger permit requirements",
                "Xcel Energy EV rebate",
                "EVITP certified electrician",
            ],
            "canonical": "/faq",
        },
        "hero": {
            "headline": "Frequently Asked Questions",
            "subheadline": f"Common questions about EV charger installation in {city} and {region}.",
        },
        "faqs": faqs,
    }

    return faq_page, log


def generate_blog_posts(
    llm, merged: dict, business: dict,
    city: str, bstate: str, vertical_name: str,
    local_details: str, tone: str,
) -> tuple[list[dict], list[str]]:
    """Generate blog posts."""
    log: list[str] = []
    blog_topics = merged.get("blog_topics", [])
    generated_posts: list[dict] = []

    for topic in blog_topics:
        title = topic["title_pattern"].replace("{city}", city).replace("{state}", bstate)
        slug = topic["slug_pattern"].replace("{city}", city.lower().replace(" ", "-")).replace("{state}", bstate.lower())

        log.append(f"Generating blog: {title}")

        blog_chain = BLOG_POST_PROMPT | llm
        blog_raw = safe_invoke(blog_chain, {
            "tone": tone,
            "title": title,
            "business_name": business["name"],
            "city": city,
            "state": bstate,
            "vertical_name": vertical_name,
            "content_guidelines": topic.get("content_guidelines", ""),
            "local_details": local_details,
        }, label=f"blog:{slug}")

        post_content = None
        if blog_raw:
            try:
                post_content = enforce_seo_limits(parse_json(blog_raw))
            except json.JSONDecodeError:
                pass
        if not post_content:
            post_content = {
                "seo": {"title": title, "description": "", "keywords": []},
                "excerpt": "",
                "sections": [{"heading": title, "body": "Content coming soon."}],
            }

        generated_posts.append({
            "slug": slug,
            "title": title,
            "date": "2026-03-01",
            "excerpt": post_content.get("excerpt", ""),
            "seo": {
                **post_content.get("seo", {}),
                # Always hard-set canonical and noindex — never trust LLM for these
                "canonical": f"/blog/{slug}",
                "noindex": False,
            },
            "sections": post_content.get("sections", []),
        })

    log.append(f"Generated {len(generated_posts)} blog posts")
    return generated_posts, log


def generate_navigation(
    llm, business: dict, services: list[dict],
) -> tuple[dict, list[str]]:
    """Generate navigation structure."""
    log: list[str] = ["Generating navigation"]

    nav_chain = NAVIGATION_PROMPT | llm
    nav_raw = safe_invoke(nav_chain, {
        "business_name": business["name"],
        "services_json": json.dumps(
            [{"slug": s["slug"], "name": s["name"]} for s in services],
            indent=2,
        ),
    }, label="navigation")

    if nav_raw:
        try:
            navigation = parse_json(nav_raw)
        except json.JSONDecodeError:
            navigation = generate_fallback_navigation(services)
    else:
        navigation = generate_fallback_navigation(services)

    return navigation, log


def generate_testimonials_and_team(
    llm, merged: dict, business: dict,
    city: str, bstate: str, region: str,
    services_list: str, vertical_name: str, tone: str,
) -> tuple[list[dict], list[dict], list[str]]:
    """Generate testimonials and team members."""
    log: list[str] = []

    # Additional testimonials
    seed_testimonials = merged.get("testimonials", [])
    if len(seed_testimonials) < 5:
        log.append(f"Generating additional testimonials ({len(seed_testimonials)} seeded, need 5+)")
        extra_testimonials = generate_extra_testimonials(
            llm, business, city, bstate, region, services_list,
            seed_testimonials, vertical_name, tone
        )
        extra_testimonials = [t for t in extra_testimonials if isinstance(t, dict) and "name" in t and "text" in t]
        all_testimonials = seed_testimonials + extra_testimonials
    else:
        all_testimonials = seed_testimonials

    # Additional team members
    seed_team = merged.get("team", [])
    if len(seed_team) < 4:
        log.append(f"Generating additional team members ({len(seed_team)} seeded, need 4+)")
        extra_team = generate_extra_team(
            llm, business, city, bstate, vertical_name,
            seed_team, tone
        )
        extra_team = [t for t in extra_team if isinstance(t, dict) and "name" in t and "role" in t]
        all_team = seed_team + extra_team
    else:
        all_team = seed_team

    return all_testimonials, all_team, log
