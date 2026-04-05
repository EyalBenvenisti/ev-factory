"""
Generate 15 square "Recently Installed" carousel images using Gemini 3.1 Flash Image.
Images saved as carousel-01.webp … carousel-15.webp

Usage:
    PYTHONPATH=. python3 gen_carousel_images.py
"""
from __future__ import annotations

import os
import shutil
import time
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(override=True)

from src.nodes.image_generator import (
    _build_carousel_prompts,
    _generate_with_fallback,
)

SITE_SLUG  = "minneapolis-ev-charger"
CITY       = "Minneapolis"
STATE_ABBR = "MN"
CACHE_DIR  = Path("input") / "generated-images" / SITE_SLUG
OUTPUT_DIR = Path("output") / SITE_SLUG / "public" / "ev-images"


def main() -> None:
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        print("❌  GEMINI_API_KEY not set")
        return

    from google import genai
    client = genai.Client(api_key=api_key)

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    prompts = _build_carousel_prompts(CITY, STATE_ABBR)[:15]   # first 15

    total  = len(prompts)
    done   = 0
    failed = 0

    print(f"🖼️  Generating {total} carousel images for {SITE_SLUG} via Gemini 3.1\n")

    for idx, (label, prompt) in enumerate(prompts, start=1):
        fname      = f"carousel-{idx:02d}.webp"
        cache_path = CACHE_DIR / fname

        if cache_path.exists():
            print(f"  ✓  cached  {fname}  ({cache_path.stat().st_size // 1024}KB)")
            shutil.copy2(cache_path, OUTPUT_DIR / fname)
            done += 1
            continue

        print(f"  🎨 [{idx}/{total}] {label} …", end="", flush=True)
        success = _generate_with_fallback(
            client, prompt, cache_path,
            gemini_primary=True,   # Gemini 3.1 Flash Image is primary for carousel
        )

        if success:
            done += 1
            shutil.copy2(cache_path, OUTPUT_DIR / fname)
            print(f" ✅  ({cache_path.stat().st_size // 1024}KB)")
        else:
            failed += 1
            print(f" ❌  FAILED")

        time.sleep(2)   # respect rate limits

    print(f"\n{'='*50}")
    print(f"✅  {done} done  |  ❌  {failed} failed  |  Total: {total}")
    print(f"Output → {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
