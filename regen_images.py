"""
Standalone image regeneration script.
Generates all hero + service images for minneapolis-ev-charger
using the prompts from image_generator.py, then copies them
directly into the site output.

Usage:
    PYTHONPATH=. python3 regen_images.py
"""
from __future__ import annotations

import json
import os
import shutil
import time
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(override=True)

# Import prompt builders and generator functions from the existing node
from src.nodes.image_generator import (
    _build_prompts,
    _build_hero_prompts,
    _generate_with_fallback,
)

SITE_SLUG  = "minneapolis-ev-charger"
CITY       = "Minneapolis"
STATE_ABBR = "MN"
CACHE_DIR  = Path("input") / "generated-images" / SITE_SLUG
OUTPUT_DIR = Path("output") / SITE_SLUG / "public" / "ev-images"

SERVICES = [
    "home-ev-charger-installation",
    "tesla-wall-connector-installation",
    "panel-upgrade-for-ev-charger",
    "ev-charger-permit-and-inspection",
    "ev-charger-repair-service",
    "ev-readiness-inspection",
    "rebate-and-utility-program-assistance",
    "hyundai-kia-ev-charger-installation",
    "rv-and-high-power-outlet-installation",
    "two-ev-household-dual-charger",
    "ford-f150-lightning-charger-installation",
]


def main() -> None:
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        print("❌  GEMINI_API_KEY not set")
        return

    from google import genai
    client = genai.Client(api_key=api_key)

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    service_prompts = _build_prompts(CITY, STATE_ABBR)
    hero_prompts    = _build_hero_prompts(CITY, STATE_ABBR)

    # Build full job list
    jobs: list[tuple[str, str, str]] = []
    for hero_key, prompt in hero_prompts.items():
        jobs.append((f"{hero_key}.webp", prompt, hero_key))
    for slug in SERVICES:
        prompt = service_prompts.get(slug, service_prompts["_default"])
        jobs.append((f"svc-{slug}.webp", prompt, slug))

    total   = len(jobs)
    done    = 0
    failed  = 0
    manifest: list[dict] = []

    print(f"🖼️  Generating {total} images for {SITE_SLUG}\n")

    for fname, prompt, label in jobs:
        cache_path = CACHE_DIR / fname

        if cache_path.exists():
            print(f"  ✓  cached  {fname}")
            manifest.append({"filename": fname, "label": label, "cached": True})
            # Still copy to output in case it's missing there
            shutil.copy2(cache_path, OUTPUT_DIR / fname)
            done += 1
            continue

        print(f"  🎨 [{done+1}/{total}] {label} …", end="", flush=True)
        success = _generate_with_fallback(
            client, prompt, cache_path,
            gemini_primary=False,   # Use Imagen 4 primary for all hero/service
        )

        if success:
            done += 1
            manifest.append({"filename": fname, "label": label, "cached": False})
            shutil.copy2(cache_path, OUTPUT_DIR / fname)
            print(f" ✅  ({cache_path.stat().st_size // 1024}KB)")
            time.sleep(1.5)
        else:
            failed += 1
            manifest.append({"filename": fname, "label": label, "failed": True})
            print(f" ❌ FAILED")

    # Write manifest
    with open(CACHE_DIR / "manifest.json", "w") as f:
        json.dump(manifest, f, indent=2)

    print(f"\n{'='*50}")
    print(f"✅  {done} generated/copied  |  ❌ {failed} failed  |  Total: {total}")
    print(f"Output: {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
