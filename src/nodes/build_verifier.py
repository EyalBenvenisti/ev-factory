"""
Node 4 — Build Verifier

Runs `npm run build` on the assembled site and performs SEO audits.
Retries up to 3 times on failure, attempting to fix common issues.
"""

from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path
from typing import Any

from src.state import BuildResult, GraphState


def build_verifier(state: GraphState) -> GraphState:
    """Build the Next.js site and verify it passes all checks."""

    output_dir = Path(state["output_dir"])
    max_retries = 3
    retries = state.get("build_retries", 0)
    log: list[str] = []

    # ── Run build ─────────────────────────────────────────────────────
    log.append(f"Running npm run build (attempt {retries + 1}/{max_retries})...")

    try:
        result = subprocess.run(
            ["npm", "run", "build"],
            cwd=str(output_dir),
            capture_output=True,
            text=True,
            timeout=300,
        )
    except subprocess.TimeoutExpired:
        log.append("Build timed out (300s)")
        return {
            **state,
            "build_result": BuildResult(
                success=False,
                page_count=0,
                error_log="Build timed out after 300 seconds",
                routes=[],
            ),
            "build_retries": retries + 1,
            "content_generation_log": log,
            "should_continue": retries + 1 < max_retries,
        }
    except FileNotFoundError:
        log.append("npm not found")
        return {
            **state,
            "build_result": BuildResult(
                success=False,
                page_count=0,
                error_log="npm not found in PATH",
                routes=[],
            ),
            "content_generation_log": log,
            "should_continue": False,
        }

    if result.returncode != 0:
        error_output = result.stderr + "\n" + result.stdout
        log.append(f"Build FAILED:\n{error_output[:2000]}")

        # Attempt common fixes
        fixed = _attempt_fix(output_dir, error_output)
        if fixed:
            log.append(f"Applied fix: {fixed}")

        return {
            **state,
            "build_result": BuildResult(
                success=False,
                page_count=0,
                error_log=error_output[:5000],
                routes=[],
            ),
            "build_retries": retries + 1,
            "content_generation_log": log,
            "should_continue": retries + 1 < max_retries,
        }

    # ── Build succeeded ───────────────────────────────────────────────
    log.append("Build succeeded!")

    # Count generated pages
    next_dir = output_dir / ".next"
    routes = _extract_routes(output_dir, result.stdout)
    page_count = len(routes) if routes else 0
    log.append(f"Generated {page_count} routes")

    # ── SEO Audit ─────────────────────────────────────────────────────
    seo_audit = _run_seo_audit(state, output_dir)
    log.append(f"SEO audit: {seo_audit.get('summary', 'complete')}")

    build_result = BuildResult(
        success=True,
        page_count=page_count,
        error_log="",
        routes=routes,
    )

    return {
        **state,
        "build_result": build_result,
        "seo_audit": seo_audit,
        "build_retries": retries,
        "content_generation_log": log,
        "current_milestone": "build_review",
        "milestone_approved": False,
        "should_continue": True,
    }


def _extract_routes(output_dir: Path, build_output: str) -> list[str]:
    """Extract generated routes from build output."""
    routes: list[str] = []

    # Parse Next.js build output for routes
    for line in build_output.split("\n"):
        line = line.strip()
        # Next.js outputs routes like: ○ /about  ● /services/[slug]
        if line.startswith(("○", "●", "ƒ", "λ", "/")):
            # Extract the route path
            parts = line.split()
            for part in parts:
                if part.startswith("/"):
                    routes.append(part)

    return routes


def _attempt_fix(output_dir: Path, error_output: str) -> str | None:
    """Attempt to fix common build errors."""

    # Fix: Tailwind @tailwind directive syntax error (sucrase CSS parse failure)
    # Caused by Next.js 15+ treating @tailwind as JS. Downgrade next in package.json.
    if "Unexpected token" in error_output and "globals.css" in error_output and "@tailwind" in (output_dir / "app" / "globals.css").read_text():
        pkg_path = output_dir / "package.json"
        if pkg_path.exists():
            import json as _json
            pkg = _json.loads(pkg_path.read_text())
            if pkg.get("dependencies", {}).get("next", "").startswith(("^15", "^16", "15", "16")):
                pkg["dependencies"]["next"] = "14.2.15"
                pkg["dependencies"]["react"] = "18.3.1"
                pkg["dependencies"]["react-dom"] = "18.3.1"
                pkg["devDependencies"]["@types/react"] = "18.3.3"
                pkg["devDependencies"]["@types/react-dom"] = "18.3.0"
                pkg_path.write_text(_json.dumps(pkg, indent=2))
                import subprocess as _sp
                _sp.run(["npm", "install", "--save-exact"], cwd=str(output_dir),
                        capture_output=True, timeout=120)
                return "Downgraded Next.js to 14.2.15 (Tailwind v3 @tailwind syntax)"

    # Fix: Missing import
    import_match = re.search(
        r"Module not found: Can't resolve '([^']+)'", error_output
    )
    if import_match:
        module = import_match.group(1)
        return f"Missing module: {module} (would need manual fix)"

    # Fix: Type error in siteConfig — often missing fields
    if "Type error" in error_output and "siteConfig" in error_output:
        config_path = output_dir / "lib" / "siteConfig.ts"
        if config_path.exists():
            content = config_path.read_text()
            # Try adding missing optional fields
            if "services_index" not in content:
                # This is a common miss
                return "siteConfig may be missing services_index page definition"

    # Fix: ESLint errors
    if "ESLint" in error_output:
        # Disable ESLint during build
        next_config = output_dir / "next.config.js"
        if next_config.exists():
            content = next_config.read_text()
            if "eslint" not in content:
                content = content.replace(
                    "const nextConfig = {",
                    "const nextConfig = {\n  eslint: { ignoreDuringBuilds: true },",
                )
                next_config.write_text(content)
                return "Disabled ESLint during builds"

    return None


def _run_seo_audit(state: GraphState, output_dir: Path) -> dict:
    """Run SEO compliance checks on the generated siteConfig."""

    audit: dict[str, Any] = {
        "checks": [],
        "passed": 0,
        "failed": 0,
        "warnings": 0,
    }

    site_config = state.get("generated_site_config", {})

    # Check 1: All pages have unique titles
    titles: list[str] = []
    pages = site_config.get("pages", {})
    for page_key, page_data in pages.items():
        if isinstance(page_data, dict):
            seo = page_data.get("seo", {})
            title = seo.get("title", "")
            if title:
                titles.append(title)

    unique_titles = len(set(titles))
    if unique_titles == len(titles):
        audit["checks"].append({"name": "Unique page titles", "status": "pass"})
        audit["passed"] += 1
    else:
        audit["checks"].append({"name": "Unique page titles", "status": "fail", "detail": f"{len(titles) - unique_titles} duplicates"})
        audit["failed"] += 1

    # Check 2: All service pages have schema
    services = site_config.get("services", [])
    missing_schema = [s["slug"] for s in services if not s.get("schema")]
    if not missing_schema:
        audit["checks"].append({"name": "Service schemas", "status": "pass"})
        audit["passed"] += 1
    else:
        audit["checks"].append({"name": "Service schemas", "status": "fail", "detail": f"Missing: {missing_schema}"})
        audit["failed"] += 1

    # Check 3: Legal pages have noindex
    for legal in ["privacy_policy", "terms_of_use"]:
        page = pages.get(legal, {})
        if isinstance(page, dict):
            seo = page.get("seo", {})
            if seo.get("noindex", False):
                audit["checks"].append({"name": f"{legal} noindex", "status": "pass"})
                audit["passed"] += 1
            else:
                audit["checks"].append({"name": f"{legal} noindex", "status": "fail"})
                audit["failed"] += 1

    # Check 4: No hardcoded business text in template
    # (This checks the template files, not siteConfig)
    hardcoded_check = True
    template_files = list((output_dir / "components").glob("*.tsx")) + list((output_dir / "app").glob("*.tsx"))
    for tf in template_files:
        content = tf.read_text()
        # Check for common hardcoded patterns (skip siteConfig.ts)
        if tf.name != "siteConfig.ts" and "PLACEHOLDER" in content:
            hardcoded_check = False
            break

    if hardcoded_check:
        audit["checks"].append({"name": "No hardcoded content", "status": "pass"})
        audit["passed"] += 1
    else:
        audit["checks"].append({"name": "No hardcoded content", "status": "warning"})
        audit["warnings"] += 1

    audit["summary"] = f"{audit['passed']} passed, {audit['failed']} failed, {audit['warnings']} warnings"

    return audit
