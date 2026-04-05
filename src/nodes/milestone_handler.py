"""
Human-in-the-loop milestone handler.

Pauses the pipeline at each milestone for human review and approval.
"""

from __future__ import annotations

import json
from typing import Any

from src.state import GraphState


def milestone_handler(state: GraphState) -> GraphState:
    """Handle milestone review — prompts user for approval."""

    milestone = state.get("current_milestone", "")
    log: list[str] = []

    # ── Auto-approve shortcut (from --auto-approve flag) ──────────────
    if state.get("auto_approve", False):
        print(f"\n✅ Auto-approving milestone: {milestone}")
        return {
            **state,
            "milestone_approved": True,
            "should_continue": True,
            "content_generation_log": [f"Milestone '{milestone}' auto-approved"],
        }

    if milestone == "content_review":
        _display_content_review(state)
    elif milestone == "build_review":
        _display_build_review(state)
    elif milestone == "deploy_review":
        _display_deploy_review(state)
    else:
        log.append(f"Unknown milestone: {milestone}")
        return {**state, "content_generation_log": log, "should_continue": True}

    # Ask for approval
    print("\n" + "=" * 60)
    print(f"MILESTONE: {milestone.upper().replace('_', ' ')}")
    print("=" * 60)

    while True:
        response = input("\nApprove and continue? [y/n/details]: ").strip().lower()
        if response in ("y", "yes"):
            log.append(f"Milestone '{milestone}' approved")
            return {
                **state,
                "milestone_approved": True,
                "content_generation_log": log,
                "should_continue": True,
            }
        elif response in ("n", "no"):
            log.append(f"Milestone '{milestone}' rejected")
            return {
                **state,
                "milestone_approved": False,
                "content_generation_log": log,
                "should_continue": False,
            }
        elif response == "details":
            _show_details(state, milestone)
        else:
            print("Please enter 'y', 'n', or 'details'")


def _display_content_review(state: GraphState) -> None:
    """Display content review summary."""
    config = state.get("generated_site_config", {})
    business = config.get("business", {})
    services = config.get("services", [])
    pages = config.get("pages", {})
    blog = config.get("blog", {}).get("posts", [])

    print("\n📝 CONTENT REVIEW")
    print(f"  Business: {business.get('name', 'N/A')}")
    print(f"  Services: {len(services)}")
    print(f"  Pages: {len(pages)}")
    print(f"  Blog posts: {len(blog)}")
    print(f"  Testimonials: {len(config.get('testimonials', []))}")
    print(f"  FAQs: {len(pages.get('faq', {}).get('faqs', []))}")
    print(f"  Trust indicators: {len(config.get('trust_indicators', []))}")

    print("\n  Services:")
    for svc in services:
        featured = " ⭐" if svc.get("featured") else ""
        print(f"    - {svc['name']}{featured}")

    print("\n  Pages:")
    for key in pages:
        page = pages[key]
        title = ""
        if isinstance(page, dict):
            title = page.get("seo", {}).get("title", "")
        print(f"    - {key}: {title[:60]}")


def _display_build_review(state: GraphState) -> None:
    """Display build review summary."""
    build = state.get("build_result", {})
    seo = state.get("seo_audit", {})

    print("\n🏗️  BUILD REVIEW")
    print(f"  Build: {'✅ PASSED' if build.get('success') else '❌ FAILED'}")
    print(f"  Pages: {build.get('page_count', 0)}")
    print(f"  Output: {state.get('output_dir', 'N/A')}")

    if seo:
        print(f"\n  SEO Audit: {seo.get('summary', 'N/A')}")
        for check in seo.get("checks", []):
            icon = "✅" if check["status"] == "pass" else "❌" if check["status"] == "fail" else "⚠️"
            print(f"    {icon} {check['name']}")


def _display_deploy_review(state: GraphState) -> None:
    """Display deployment review summary."""
    print("\n🚀 DEPLOYMENT REVIEW")
    print(f"  GitHub: {state.get('github_repo_url', 'N/A')}")
    print(f"  Vercel: {state.get('vercel_project_url', 'N/A')}")
    print(f"  Live URL: {state.get('live_url', 'N/A')}")


def _show_details(state: GraphState, milestone: str) -> None:
    """Show detailed information for the current milestone."""
    if milestone == "content_review":
        config = state.get("generated_site_config", {})
        print("\n" + json.dumps(config, indent=2, default=str)[:5000])
        print("\n... (truncated)")
    elif milestone == "build_review":
        build = state.get("build_result", {})
        print("\nRoutes:")
        for route in build.get("routes", []):
            print(f"  {route}")
        seo = state.get("seo_audit", {})
        print("\nSEO Audit Details:")
        print(json.dumps(seo, indent=2))
    elif milestone == "deploy_review":
        print(f"\nGitHub: {state.get('github_repo_url', 'N/A')}")
        print(f"Vercel: {state.get('vercel_project_url', 'N/A')}")
        print(f"Live: {state.get('live_url', 'N/A')}")
