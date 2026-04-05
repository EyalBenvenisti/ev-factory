"""
EV Factory v1 — CLI entry point.

Usage:
    PYTHONPATH=. python src/main.py --site input/sites/minneapolis-ev-charger.json
    PYTHONPATH=. python src/main.py --site input/sites/eden-prairie-ev-charger.json --template templates/ev-charger-1
    PYTHONPATH=. python src/main.py --site input/sites/bloomington-ev-charger.json --output ./output --skip-deploy
    PYTHONPATH=. python src/main.py --all --skip-deploy --auto-approve
    PYTHONPATH=. python src/main.py --batch "minneapolis-*" --skip-deploy --auto-approve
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

    parser = argparse.ArgumentParser(
        description="EV Factory v1 — LangGraph pipeline for generating EV charger installation websites",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s --site input/sites/minneapolis-ev-charger.json
  %(prog)s --site input/sites/eden-prairie-ev-charger.json --skip-deploy
  %(prog)s --all --skip-deploy --auto-approve
  %(prog)s --batch "*-ev-charger" --skip-deploy --auto-approve
  %(prog)s --batch "minneapolis-*" --skip-deploy --auto-approve --verbose
        """,
    )
    parser.add_argument(
        "--site",
        help="Path to a single site configuration JSON file",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Process ALL site configs in input/sites/",
    )
    parser.add_argument(
        "--batch",
        metavar="PATTERN",
        help="Process site configs matching a glob pattern (e.g. 'minneapolis-*', '*-ev-charger')",
    )
    parser.add_argument(
        "--template",
        default=os.getenv("TEMPLATE_PATH", "templates/ev-charger-1"),
        help="Path to the Next.js template (default: templates/ev-charger-1)",
    )
    parser.add_argument(
        "--output",
        default=os.getenv("OUTPUT_DIR", "output"),
        help="Output directory for generated sites (default: output)",
    )
    parser.add_argument(
        "--skip-deploy",
        action="store_true",
        help="Skip GitHub push and Vercel deployment (build only)",
    )
    parser.add_argument(
        "--auto-approve",
        action="store_true",
        help="Auto-approve all milestones (no human-in-the-loop)",
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Enable verbose logging",
    )

    args = parser.parse_args()

    # ── Resolve which site(s) to process ──────────────────────────────
    sites_dir = Path("input/sites")
    site_paths: list[Path] = []

    if args.all:
        if not sites_dir.exists():
            print(f"❌ Sites directory not found: {sites_dir}")
            sys.exit(1)
        site_paths = sorted(sites_dir.glob("*.json"))
        if not site_paths:
            print(f"❌ No site configs found in {sites_dir}")
            sys.exit(1)
    elif args.batch:
        if not sites_dir.exists():
            print(f"❌ Sites directory not found: {sites_dir}")
            sys.exit(1)
        pattern = args.batch if args.batch.endswith(".json") else f"{args.batch}.json"
        site_paths = sorted(
            p for p in sites_dir.glob("*.json")
            if fnmatch.fnmatch(p.name, pattern)
        )
        if not site_paths:
            print(f"❌ No site configs match pattern '{args.batch}' in {sites_dir}")
            sys.exit(1)
    elif args.site:
        p = Path(args.site)
        if not p.exists():
            print(f"❌ Site config not found: {p}")
            sys.exit(1)
        site_paths = [p]
    else:
        print("❌ Specify --site, --all, or --batch")
        parser.print_help()
        sys.exit(1)

    # Validate template exists
    template_path = Path(args.template)
    if not template_path.exists():
        print(f"❌ Template not found: {template_path}")
        print(f"  Create it by running: ln -s /path/to/mn-ev-charger-installation {template_path}")
        sys.exit(1)

    # Validate API keys
    missing_keys = []
    if not os.getenv("OPENAI_API_KEY"):
        missing_keys.append("OPENAI_API_KEY")
    if not args.skip_deploy:
        if not os.getenv("VERCEL_TOKEN"):
            missing_keys.append("VERCEL_TOKEN")
        if not os.getenv("GITHUB_TOKEN"):
            missing_keys.append("GITHUB_TOKEN")

    if missing_keys:
        print(f"❌ Missing environment variables: {', '.join(missing_keys)}")
        print("  Set them in your .env file or environment")
        sys.exit(1)

    # Import graph (late import so missing deps fail after arg parsing)
    try:
        from src.graph import compile_graph
    except ImportError as e:
        print(f"❌ Failed to import graph: {e}")
        print("  Install dependencies: pip install -r requirements.txt")
        sys.exit(1)

    # Handle skip-deploy by patching deployer to no-op
    if args.skip_deploy:
        _patch_skip_deploy()

    # Handle auto-approve by patching milestone handler
    if args.auto_approve:
        _patch_auto_approve()

    # ── Run pipeline for each site ────────────────────────────────────
    total = len(site_paths)
    results_summary: list[dict] = []
    batch_start = time.time()

    if total > 1:
        print()
        print("=" * 60)
        print(f"⚡ EV FACTORY v1 — BATCH MODE ({total} sites)")
        print("=" * 60)
        for i, sp in enumerate(site_paths, 1):
            print(f"  {i:>2}. {sp.stem}")
        print("=" * 60)
        print()

    for site_num, site_config_path in enumerate(site_paths, 1):
        site_result = _run_single_site(
            site_config_path=site_config_path,
            template_path=template_path,
            output_dir=args.output,
            skip_deploy=args.skip_deploy,
            auto_approve=args.auto_approve,
            verbose=args.verbose,
            site_num=site_num,
            total=total,
        )
        results_summary.append(site_result)

    # ── Batch summary ─────────────────────────────────────────────────
    if total > 1:
        batch_elapsed = time.time() - batch_start
        passed = sum(1 for r in results_summary if r["success"])
        failed = total - passed

        print()
        print("=" * 60)
        print(f"📊 BATCH COMPLETE — {passed}/{total} succeeded, {failed} failed")
        print(f"   Total time: {batch_elapsed:.1f}s ({batch_elapsed/total:.1f}s avg)")
        print("=" * 60)
        for r in results_summary:
            status = "✅" if r["success"] else "❌"
            print(f"  {status} {r['slug']:40s} ({r['elapsed']:.0f}s)")
        print("=" * 60)
        print()

        sys.exit(0 if failed == 0 else 1)
    else:
        sys.exit(0 if results_summary[0]["success"] else 1)


def _run_single_site(
    site_config_path: Path,
    template_path: Path,
    output_dir: str,
    skip_deploy: bool,
    auto_approve: bool,
    verbose: bool,
    site_num: int,
    total: int,
) -> dict:
    """Run the pipeline for a single site. Returns a summary dict."""
    from src.graph import compile_graph

    with open(site_config_path) as f:
        site_config = json.load(f)

    business_name = site_config.get("business", {}).get("name", "Unknown")
    slug = site_config.get("deployment", {}).get("slug", "unknown")

    prefix = f"[{site_num}/{total}] " if total > 1 else ""

    print()
    print("=" * 60)
    print(f"⚡ {prefix}EV FACTORY v1")
    print("=" * 60)
    print(f"  Site: {business_name}")
    print(f"  Slug: {slug}")
    print(f"  Config: {site_config_path}")
    print(f"  Template: {template_path}")
    print(f"  Output: {output_dir}")
    print(f"  Deploy: {'No (--skip-deploy)' if skip_deploy else 'Yes'}")
    print(f"  Auto-approve: {'Yes' if auto_approve else 'No (human review)'}")
    print("=" * 60)
    print()

    # Build initial state
    initial_state = {
        "site_config_path": str(site_config_path.resolve()),
        "template_path": str(template_path.resolve()),
        "output_dir": str(Path(output_dir).resolve()),
        "site_config": {},
        "vertical_config": {},
        "merged_config": {},
        "generated_site_config": {},
        "content_generation_log": [],
        "images_copied": False,
        "site_config_ts_path": "",
        "build_result": {},
        "seo_audit": {},
        "build_retries": 0,
        "github_repo_url": "",
        "vercel_project_url": "",
        "live_url": "",
        "deploy_retries": 0,
        "current_milestone": "",
        "milestone_approved": False,
        "auto_approve": auto_approve,
        "errors": [],
        "should_continue": True,
    }

    start_time = time.time()
    compiled = compile_graph()

    print(f"🚀 {prefix}Starting pipeline for {slug}...\n")

    success = False
    try:
        result = compiled.invoke(initial_state)
        build = result.get("build_result", {})
        success = bool(build.get("success"))
    except KeyboardInterrupt:
        print(f"\n\n⚠️  Pipeline interrupted by user for {slug}")
        return {"slug": slug, "success": False, "elapsed": time.time() - start_time}
    except Exception as e:
        print(f"\n❌ Pipeline failed for {slug}: {e}")
        if verbose:
            import traceback
            traceback.print_exc()
        return {"slug": slug, "success": False, "elapsed": time.time() - start_time}

    elapsed = time.time() - start_time

    # Display results
    print()
    print("=" * 60)
    print(f"📊 {prefix}PIPELINE COMPLETE — {slug}")
    print("=" * 60)
    print(f"  Duration: {elapsed:.1f}s")
    print(f"  Output: {result.get('output_dir', 'N/A')}")
    print(f"  Build: {'✅ PASSED' if success else '❌ FAILED'}")
    print(f"  Pages: {build.get('page_count', 0)}")

    if not skip_deploy:
        print(f"  GitHub: {result.get('github_repo_url', 'N/A')}")
        print(f"  Vercel: {result.get('vercel_project_url', 'N/A')}")
        print(f"  Live: {result.get('live_url', 'N/A')}")

    errors = result.get("errors", [])
    if errors:
        print(f"\n  ⚠️  Warnings/Errors ({len(errors)}):")
        for err in errors[-10:]:
            print(f"    - {err}")

    log = result.get("content_generation_log", [])
    if log and verbose:
        print(f"\n  📝 Log ({len(log)} entries):")
        for entry in log:
            print(f"    - {entry}")

    print()
    print("=" * 60)

    return {"slug": slug, "success": success, "elapsed": elapsed}


def _patch_skip_deploy() -> None:
    """Replace deployer with a no-op when --skip-deploy is set."""
    import src.nodes.deployer as deployer_module

    def noop_deploy(state):
        print("⏭️  Skipping deployment (--skip-deploy)")
        return {
            **state,
            "github_repo_url": "SKIPPED",
            "vercel_project_url": "SKIPPED",
            "live_url": "SKIPPED",
            "content_generation_log": ["Deployment skipped (--skip-deploy)"],
        }

    deployer_module.deployer = noop_deploy


def _patch_auto_approve() -> None:
    """Replace milestone handler with auto-approve when --auto-approve is set."""
    import src.nodes.milestone_handler as milestone_module

    def auto_approve(state):
        milestone = state.get("current_milestone", "unknown")
        print(f"✅ Auto-approving milestone: {milestone}")
        return {
            **state,
            "milestone_approved": True,
            "should_continue": True,
            "content_generation_log": [f"Milestone '{milestone}' auto-approved"],
        }

    milestone_module.milestone_handler = auto_approve


if __name__ == "__main__":
    main()
