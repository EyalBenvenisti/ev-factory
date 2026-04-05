#!/usr/bin/env python3
"""
Generate additional blog posts for EV Factory sites.

Reads cached site configs and generates additional blog posts using
the LLM pipeline without triggering a full site rebuild.

Usage:
    PYTHONPATH=.. python scripts/generate_blog_posts.py --site minneapolis-ev-charger
    PYTHONPATH=.. python scripts/generate_blog_posts.py --all
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

from dotenv import load_dotenv


def main() -> None:
    load_dotenv(override=True)

    parser = argparse.ArgumentParser(description="Generate additional blog posts for EV sites")
    parser.add_argument("--site", help="Site slug (e.g. minneapolis-ev-charger)")
    parser.add_argument("--all", action="store_true", help="Generate for all sites with cached content")
    parser.add_argument("--topic", help="Custom blog topic to generate")
    args = parser.parse_args()

    if not args.site and not args.all:
        print("❌ Specify --site SLUG or --all")
        parser.print_help()
        sys.exit(1)

    if not os.getenv("OPENAI_API_KEY"):
        print("❌ OPENAI_API_KEY not set")
        sys.exit(1)

    cache_dir = Path("input/content-cache")
    if not cache_dir.exists():
        print(f"❌ Content cache not found: {cache_dir}")
        print("  Run the pipeline first to generate content")
        sys.exit(1)

    if args.all:
        cache_files = list(cache_dir.glob("*.json"))
    elif args.site:
        cache_files = [cache_dir / f"{args.site}.json"]
    else:
        cache_files = []

    if not cache_files:
        print("❌ No cached content found")
        sys.exit(1)

    print(f"\n⚡ EV Factory — Blog Post Generator")
    print(f"  Sites: {len(cache_files)}")

    from src.nodes.content_helpers import get_llm
    from src.nodes.prompts import BLOG_POST_PROMPT
    from src.nodes.content_helpers import safe_invoke, parse_json, enforce_seo_limits

    llm = get_llm(max_tokens=8_192)

    for cache_file in cache_files:
        slug = cache_file.stem
        print(f"\n📝 Processing: {slug}")

        with open(cache_file) as f:
            cached = json.load(f)

        site_config = cached.get("site_config", {})
        if not site_config:
            print(f"  ⚠️  No site_config in cache — skip")
            continue

        business = site_config.get("business", {})
        city = business.get("address", {}).get("city", "Minneapolis")
        bstate = business.get("address", {}).get("state", "MN")
        vertical_name = "EV Charger Installation"

        if args.topic:
            topics = [{"title_pattern": args.topic, "slug_pattern": args.topic.lower().replace(" ", "-").replace("{city}", city.lower())}]
        else:
            # Default EV-specific topics not already in the site
            existing_slugs = {p["slug"] for p in site_config.get("blog", {}).get("posts", [])}
            potential_topics = [
                {"title_pattern": f"Best Level 2 EV Chargers for Home Use in {city}", "slug_pattern": f"best-level-2-ev-chargers-home-{city.lower().replace(' ', '-')}"},
                {"title_pattern": f"EV Charging in Winter: Tips for {city} Drivers", "slug_pattern": f"ev-charging-winter-tips-{city.lower().replace(' ', '-')}"},
                {"title_pattern": f"How Long Does EV Charger Installation Take in {city}?", "slug_pattern": f"ev-charger-installation-time-{city.lower().replace(' ', '-')}"},
            ]
            topics = [t for t in potential_topics if t["slug_pattern"] not in existing_slugs]

        for topic in topics:
            title = topic["title_pattern"]
            tslug = topic["slug_pattern"]
            print(f"  Generating: {title}")

            blog_chain = BLOG_POST_PROMPT | llm
            raw = safe_invoke(blog_chain, {
                "tone": "Professional, knowledgeable, locally rooted.",
                "title": title,
                "business_name": business.get("name", ""),
                "city": city,
                "state": bstate,
                "vertical_name": vertical_name,
                "content_guidelines": "",
                "local_details": "",
            }, label=f"blog-extra:{tslug}")

            if raw:
                try:
                    post_content = enforce_seo_limits(parse_json(raw))
                    post = {
                        "slug": tslug,
                        "title": title,
                        "date": "2026-03-15",
                        "excerpt": post_content.get("excerpt", ""),
                        "seo": {**post_content.get("seo", {}), "canonical": f"/blog/{tslug}"},
                        "sections": post_content.get("sections", []),
                    }

                    # Save to _extra_posts in cache
                    cached.setdefault("_extra_posts", [])
                    cached["_extra_posts"].append(post)
                    print(f"  ✅ Generated: {title}")
                except Exception as e:
                    print(f"  ❌ Failed: {e}")

        # Save updated cache
        with open(cache_file, "w") as f:
            json.dump(cached, f, indent=2)
        print(f"  💾 Saved to cache: {cache_file.name}")

    print(f"\n✅ Blog generation complete")
    print("  Re-run the pipeline to include new posts in the built site")


if __name__ == "__main__":
    main()
