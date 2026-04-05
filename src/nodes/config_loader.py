"""
Node 1 — Config Loader

Loads the site config JSON and vertical definition (ev-charger-installation),
merges services, selects random extras from the pool, and validates required fields.
"""

from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Any

from src.state import GraphState


REQUIRED_SITE_FIELDS = [
    "site_slug",
    "vertical",
    "domain",
    "business",
    "services",
    "service_area",
    "team",
    "testimonials",
    "images",
    "seo",
    "deployment",
    "variation_seed",
]


def config_loader(state: GraphState) -> GraphState:
    """Load site + vertical configs and produce a merged config."""

    site_path = Path(state["site_config_path"])
    if not site_path.exists():
        return {
            **state,
            "errors": [f"Site config not found: {site_path}"],
            "should_continue": False,
        }

    with open(site_path, "r") as f:
        site_config: dict[str, Any] = json.load(f)

    missing = [k for k in REQUIRED_SITE_FIELDS if k not in site_config]
    if missing:
        return {
            **state,
            "errors": [f"Missing required fields in site config: {missing}"],
            "should_continue": False,
        }

    vertical_slug = site_config["vertical"]
    # Resolve project root: input/sites/ → project root
    project_root = site_path.parent.parent.parent
    vertical_path = project_root / "input" / "verticals" / f"{vertical_slug}.json"

    if not vertical_path.exists():
        return {
            **state,
            "errors": [f"Vertical definition not found: {vertical_path}"],
            "should_continue": False,
        }

    with open(vertical_path, "r") as f:
        vertical_config: dict[str, Any] = json.load(f)

    # ── Merge services ────────────────────────────────────────────────
    services_cfg = site_config.get("services", {})
    all_services: list[dict] = []

    if services_cfg.get("use_vertical_defaults", True):
        all_services = list(vertical_config.get("services", []))

    extra_slugs = services_cfg.get("extra_services", [])
    extra_pool = vertical_config.get("extra_service_pool", [])
    pool_by_slug = {s["slug"]: s for s in extra_pool}

    for slug in extra_slugs:
        if slug in pool_by_slug:
            svc = pool_by_slug.pop(slug)
            if not any(s["slug"] == svc["slug"] for s in all_services):
                all_services.append(svc)

    # Add 2 random extras from remaining pool (seeded)
    remaining_pool = list(pool_by_slug.values())
    if remaining_pool:
        rng = random.Random(site_config.get("variation_seed", 42))
        count = min(3, len(remaining_pool))
        randoms = rng.sample(remaining_pool, count)
        for svc in randoms:
            if not any(s["slug"] == svc["slug"] for s in all_services):
                all_services.append(svc)

    # Mark featured service
    featured_slug = services_cfg.get("featured_service", "")
    for svc in all_services:
        svc["featured"] = svc["slug"] == featured_slug
        if "tier" not in svc:
            svc["tier"] = "base"

    merged: dict[str, Any] = {
        "site_slug": site_config["site_slug"],
        "vertical_slug": vertical_slug,
        "vertical_name": vertical_config.get("vertical_name", ""),
        "domain": site_config["domain"],
        "business": site_config["business"],
        "services": all_services,
        "service_area": site_config["service_area"],
        "team": site_config["team"],
        "testimonials": site_config["testimonials"],
        "faqs_seed": site_config.get("faqs_seed", []),
        "images": site_config["images"],
        "seo": site_config["seo"],
        "deployment": site_config["deployment"],
        "variation_seed": site_config["variation_seed"],
        "pages_spec": vertical_config.get("pages", {}),
        "blog_topics": vertical_config.get("blog_topics", []),
        "content_tone": vertical_config.get("content_tone", ""),
        "seo_guidelines": vertical_config.get("seo_guidelines", ""),
    }

    return {
        **state,
        "site_config": site_config,
        "vertical_config": vertical_config,
        "merged_config": merged,
        "content_generation_log": [
            f"Loaded site config: {site_config['site_slug']}",
            f"Loaded vertical: {vertical_slug}",
            f"Total services: {len(all_services)}",
        ],
        "should_continue": True,
    }
