#!/usr/bin/env python3
"""
Deploy all EV Factory sites to Vercel in sequence.

Usage:
    PYTHONPATH=.. python scripts/deploy_all_vercel.py
    PYTHONPATH=.. python scripts/deploy_all_vercel.py --dry-run
    PYTHONPATH=.. python scripts/deploy_all_vercel.py --batch "minneapolis-*"
"""

from __future__ import annotations

import argparse
import fnmatch
import json
import os
import sys
import time
from pathlib import Path

from dotenv import load_dotenv


def main() -> None:
    load_dotenv(override=True)

    parser = argparse.ArgumentParser(description="Deploy all EV Factory sites to Vercel")
    parser.add_argument("--dry-run", action="store_true", help="List sites without deploying")
    parser.add_argument("--batch", metavar="PATTERN", help="Only deploy sites matching pattern")
    parser.add_argument("--auto-approve", action="store_true", default=True, help="Auto-approve milestones")
    args = parser.parse_args()

    sites_dir = Path("input/sites")
    output_dir = Path("output")
    template_path = Path(os.getenv("TEMPLATE_PATH", "templates/ev-charger-1"))

    if not sites_dir.exists():
        print(f"❌ Sites directory not found: {sites_dir}")
        sys.exit(1)

    all_sites = sorted(sites_dir.glob("*.json"))

    if args.batch:
        pattern = args.batch if args.batch.endswith(".json") else f"{args.batch}.json"
        sites = [p for p in all_sites if fnmatch.fnmatch(p.name, pattern)]
    else:
        sites = all_sites

    if not sites:
        print("❌ No matching site configs found")
        sys.exit(1)

    print(f"\n⚡ EV Factory — Deploy {len(sites)} sites to Vercel")
    print("=" * 60)
    for s in sites:
        print(f"  • {s.stem}")
    print("=" * 60)

    if args.dry_run:
        print("\n🔍 Dry run — no deployment performed")
        return

    if not os.getenv("VERCEL_TOKEN"):
        print("❌ VERCEL_TOKEN not set")
        sys.exit(1)

    # Run the pipeline for each site
    cmd_base = [sys.executable, "src/main.py", "--auto-approve"]

    for i, site_path in enumerate(sites, 1):
        slug = site_path.stem
        print(f"\n[{i}/{len(sites)}] Deploying {slug}...")

        import subprocess
        result = subprocess.run(
            [*cmd_base, "--site", str(site_path), "--template", str(template_path)],
            cwd=str(Path(__file__).parent.parent),
        )

        if result.returncode != 0:
            print(f"❌ Deployment failed for {slug}")
        else:
            print(f"✅ Deployed: {slug}")

        # Small delay between sites
        if i < len(sites):
            time.sleep(5)

    print(f"\n✅ Deployment complete for {len(sites)} sites")


if __name__ == "__main__":
    main()
