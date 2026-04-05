"""
GraphState — the shared state model for the EV Factory pipeline.
"""

from __future__ import annotations

import operator
from typing import Annotated, Any, List, TypedDict


class BuildResult(TypedDict, total=False):
    success: bool
    page_count: int
    error_log: str
    routes: List[str]


class GraphState(TypedDict, total=False):
    # ── Input ──────────────────────────────────────────────────────────
    site_config_path: str
    site_config: dict
    vertical_config: dict
    merged_config: dict

    # ── Content generation ─────────────────────────────────────────────
    generated_site_config: dict           # full siteConfig content (pre-TS)
    content_generation_log: Annotated[list[str], operator.add]

    # ── Assembly ───────────────────────────────────────────────────────
    template_path: str
    output_dir: str
    images_copied: int
    site_config_ts_path: str              # path to written siteConfig.ts

    # ── Build ──────────────────────────────────────────────────────────
    build_result: BuildResult
    seo_audit: dict
    build_retries: int

    # ── Deployment ─────────────────────────────────────────────────────
    github_repo_url: str
    vercel_project_url: str
    live_url: str
    deploy_retries: int

    # ── Control ────────────────────────────────────────────────────────
    current_milestone: str               # content_review | build_review | deploy_review
    milestone_approved: bool
    auto_approve: bool                   # True when --auto-approve is set
    errors: Annotated[list[str], operator.add]
    should_continue: bool
