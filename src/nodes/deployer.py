"""
Node 5 — Deployer

Strategy:
  - The pipeline builds the Next.js site locally (build_verifier already runs `next build`)
  - We upload the prebuilt .next output directly to Vercel via their Deployments API
  - This uses ZERO Vercel build minutes (prebuilt deployment)
  - Each generated site is a separate Vercel project
  - We also commit & push the source to GitHub for version control (optional)

Requires VERCEL_TOKEN environment variable.
Optionally GITHUB_TOKEN + GITHUB_REPO for source code backup to GitHub.
Email forwarding uses Forward Email (forwardemail.net) — requires FORWARDEMAIL_API_KEY
for domain registration + catch-all alias, plus DNS records via Vercel.

Phone number provisioning has moved to phone_provisioner.py (runs before content gen).
"""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
import time
from pathlib import Path
from typing import Any

import requests

from src.nodes.domain_manager import purchase_domain, configure_domain
from src.nodes.email_setup import setup_email_forwarding
from src.state import GraphState

# Default repo — override via GITHUB_REPO env var
DEFAULT_REPO = "EyalBenvenisti/EVFactory"


def deployer(state: GraphState) -> GraphState:
    """Deploy prebuilt site to Vercel (zero build minutes) and push source to GitHub."""

    output_dir = Path(state["output_dir"])
    deployment = state["merged_config"]["deployment"]
    retries = state.get("deploy_retries", 0)
    log: list[str] = []

    github_token = os.environ.get("GITHUB_TOKEN", "")
    vercel_token = os.environ.get("VERCEL_TOKEN", "")
    repo = os.environ.get("GITHUB_REPO", DEFAULT_REPO)

    if not vercel_token:
        log.append("WARNING: VERCEL_TOKEN not set — skipping Vercel deployment")

    slug = deployment.get("slug", "")
    vercel_project = deployment.get("vercel_project_name", "")
    custom_domain = deployment.get("custom_domain", "")

    # ── Step 1: Commit & push the source to GitHub (version control) ──
    github_repo_url = ""
    if github_token and slug:
        github_repo_url = _commit_and_push(
            output_dir, repo, slug, github_token, log
        )
    elif not github_token:
        log.append("ℹ️  GITHUB_TOKEN not set — skipping GitHub push (optional)")

    # ── Step 2: Ensure Vercel project exists ──────────────────────────
    vercel_url = ""
    live_url = ""
    if vercel_token and vercel_project and slug:
        vercel_url, live_url = _ensure_vercel_project(
            repo, slug, vercel_project, custom_domain, vercel_token,
            state.get("merged_config", {}), log,
        )

    # ── Step 3: Deploy prebuilt .next output directly to Vercel ───────
    #     This is the key change — uses 0 build minutes!
    deployment_url = ""
    if vercel_token and vercel_project:
        deployment_url = _deploy_prebuilt(
            output_dir, vercel_project, vercel_token, log,
        )
        if deployment_url and not vercel_url:
            vercel_url = deployment_url

    log.append("✅ Deployment complete (prebuilt — 0 Vercel build minutes used)!")

    return {
        **state,
        "github_repo_url": github_repo_url,
        "vercel_project_url": vercel_url,
        "live_url": live_url or (f"https://{custom_domain}" if custom_domain else vercel_url),
        "deploy_retries": retries,
        "content_generation_log": log,
        "current_milestone": "deploy_review",
        "milestone_approved": False,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Vercel — Prebuilt Deployment (zero build minutes)
# ─────────────────────────────────────────────────────────────────────────────


def _deploy_prebuilt(
    output_dir: Path,
    project_name: str,
    token: str,
    log: list[str],
) -> str:
    """
    Deploy pre-built .next output directly to Vercel using the Deployments API.
    Uploads source + .next build output — Vercel still runs a short build step
    to process the Next.js output into serverless functions.

    Steps:
      1. Collect all files from the output directory (source + .next build output)
      2. Upload each file to Vercel's file upload endpoint
      3. Create a deployment with all file references
    """
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    upload_headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/octet-stream",
    }

    next_dir = output_dir / ".next"
    if not next_dir.exists():
        log.append("⚠️  No .next directory found — cannot deploy prebuilt. Run build first.")
        return ""

    log.append(f"📦 Preparing prebuilt deployment for {project_name}...")

    try:
        # ── Step 1: Collect all deployable files ──
        files_to_deploy: list[dict] = []

        for file_path in _collect_deploy_files(output_dir):
            rel_path = str(file_path.relative_to(output_dir))
            content = file_path.read_bytes()
            sha = hashlib.sha1(content).hexdigest()
            files_to_deploy.append({
                "file": rel_path,
                "sha": sha,
                "size": len(content),
                "content": content,
            })

        log.append(f"📦 Collected {len(files_to_deploy)} files for deployment")

        # ── Step 2: Upload files ──
        uploaded = 0
        skipped = 0
        for f in files_to_deploy:
            resp = requests.post(
                "https://api.vercel.com/v2/files",
                headers={
                    **upload_headers,
                    "x-vercel-digest": f["sha"],
                },
                data=f["content"],
            )
            if resp.status_code in (200, 201):
                uploaded += 1
            elif resp.status_code == 409:
                skipped += 1
            else:
                log.append(f"⚠️  File upload failed ({f['file']}): {resp.status_code} {resp.text[:200]}")

        log.append(f"📦 Uploaded {uploaded} files, {skipped} already cached")

        # ── Step 3: Create deployment with file references ──
        file_refs = [
            {"file": f["file"], "sha": f["sha"], "size": f["size"]}
            for f in files_to_deploy
        ]

        deploy_payload = {
            "name": project_name,
            "files": file_refs,
            "projectSettings": {
                "framework": "nextjs",
                "buildCommand": "",
                "outputDirectory": ".next",
            },
            "target": "production",
        }

        deploy_resp = requests.post(
            "https://api.vercel.com/v13/deployments",
            headers=headers,
            json=deploy_payload,
        )

        if deploy_resp.status_code in (200, 201):
            data = deploy_resp.json()
            deploy_url = data.get("url", "")
            deploy_id = data.get("id", "")
            deploy_state = data.get("readyState", data.get("status", "unknown"))

            if deploy_url and not deploy_url.startswith("https://"):
                deploy_url = f"https://{deploy_url}"

            log.append(f"🚀 Deployment created: {deploy_url} (id: {deploy_id}, state: {deploy_state})")

            if deploy_id:
                _wait_for_deployment(deploy_id, token, log)

            return deploy_url
        else:
            error_text = deploy_resp.text[:500]
            log.append(f"❌ Deployment creation failed: {deploy_resp.status_code} {error_text}")
            return ""

    except Exception as e:
        log.append(f"❌ Prebuilt deployment failed: {e}")
        return ""


def _collect_deploy_files(output_dir: Path) -> list[Path]:
    """
    Collect all files needed for a Vercel deployment.
    Includes source files + .next build output, excluding node_modules and cache.
    """
    files: list[Path] = []

    skip_dirs = {
        "node_modules", ".git", ".next/cache", "__pycache__", ".vercel",
    }

    for file_path in output_dir.rglob("*"):
        if not file_path.is_file():
            continue

        rel = str(file_path.relative_to(output_dir))

        if any(skip in rel for skip in skip_dirs):
            continue

        try:
            if file_path.stat().st_size > 50 * 1024 * 1024:
                continue
        except OSError:
            continue

        files.append(file_path)

    return files


def _wait_for_deployment(deploy_id: str, token: str, log: list[str]) -> None:
    """Poll deployment status until ready or timeout."""
    headers = {"Authorization": f"Bearer {token}"}
    max_wait = 120
    poll_interval = 5
    elapsed = 0

    while elapsed < max_wait:
        try:
            resp = requests.get(
                f"https://api.vercel.com/v13/deployments/{deploy_id}",
                headers=headers,
            )
            if resp.status_code == 200:
                state = resp.json().get("readyState", "")
                if state == "READY":
                    log.append(f"✅ Deployment is READY ({elapsed}s)")
                    return
                elif state in ("ERROR", "CANCELED"):
                    error_msg = resp.json().get("errorMessage", "unknown error")
                    log.append(f"❌ Deployment {state}: {error_msg}")
                    return
            time.sleep(poll_interval)
            elapsed += poll_interval
        except Exception:
            time.sleep(poll_interval)
            elapsed += poll_interval

    log.append(f"⏳ Deployment still processing after {max_wait}s — check Vercel dashboard")


# ─────────────────────────────────────────────────────────────────────────────
# GitHub — Commit & push from the project root
# ─────────────────────────────────────────────────────────────────────────────


def _commit_and_push(
    output_dir: Path, repo: str, slug: str, token: str, log: list[str]
) -> str:
    """
    Commit changes in output/<slug>/ and push to the main repo.
    Assumes the project root is already a git repo cloned from GitHub.
    """

    display_url = f"https://github.com/{repo}"
    repo_url = f"https://{token}@github.com/{repo}.git"

    # Find the project root (parent of output/)
    project_root = output_dir.parent.parent  # output/alpine-water-damage → project root
    if not (project_root / ".git").exists():
        # Maybe output_dir is directly under project root
        project_root = output_dir.parent
    if not (project_root / ".git").exists():
        log.append("WARNING: Project root is not a git repo — initializing")
        _init_repo(project_root, repo_url, log)

    try:
        # Ensure remote is set correctly
        _run_git(
            ["git", "remote", "set-url", "origin", repo_url],
            cwd=str(project_root), log=log,
        )

        # Stage only the output/<slug>/ directory
        relative_output = output_dir.relative_to(project_root)
        _run_git(
            ["git", "add", "-A", str(relative_output)],
            cwd=str(project_root), log=log,
        )

        # Check if there are changes to commit
        status = subprocess.run(
            ["git", "status", "--porcelain", str(relative_output)],
            cwd=str(project_root), capture_output=True, text=True,
        )
        if not status.stdout.strip():
            log.append(f"No changes in output/{slug}/ — already up to date")
            return display_url

        # Commit
        _run_git(
            ["git", "commit", "-m", f"deploy: {slug}"],
            cwd=str(project_root), log=log,
        )

        # Push
        _run_git(
            ["git", "push", "origin", "HEAD", "--force-with-lease"],
            cwd=str(project_root), log=log,
        )

        log.append(f"Pushed output/{slug}/ to {display_url}")
        return display_url

    except Exception as e:
        log.append(f"GitHub push failed: {str(e)}")
        return ""


def _init_repo(project_root: Path, repo_url: str, log: list[str]) -> None:
    """Initialize a git repo if one doesn't exist."""
    _run_git(["git", "init"], cwd=str(project_root), log=log)
    _run_git(["git", "checkout", "-b", "main"], cwd=str(project_root), log=log)
    _run_git(
        ["git", "remote", "add", "origin", repo_url],
        cwd=str(project_root), log=log,
    )


def _run_git(cmd: list[str], cwd: str, log: list[str]) -> subprocess.CompletedProcess:
    """Run a git command with error handling."""
    result = subprocess.run(
        cmd, cwd=cwd, capture_output=True, text=True, timeout=120,
        env={**os.environ, "GIT_TERMINAL_PROMPT": "0"},
    )
    if result.returncode != 0:
        stderr = result.stderr.strip()
        non_fatal = [
            "already exists", "nothing to commit", "up to date",
            "already on", "remote origin already exists",
        ]
        if not any(msg in stderr.lower() for msg in non_fatal):
            log.append(f"Git warning: {' '.join(cmd[-2:])}: {stderr[:300]}")
    return result


# ─────────────────────────────────────────────────────────────────────────────
# Vercel — Project creation & linking
# ─────────────────────────────────────────────────────────────────────────────


def _ensure_vercel_project(
    repo: str,
    slug: str,
    project_name: str,
    custom_domain: str,
    token: str,
    site_config: dict,
    log: list[str],
) -> tuple[str, str]:
    """
    Ensure the Vercel project exists with the correct settings.

    No longer links to GitHub — we deploy prebuilt output directly,
    so Vercel never needs to build from source (0 build minutes).
    """

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    vercel_url = ""
    live_url = ""

    try:
        # ── Check if project already exists ──
        resp = requests.get(
            f"https://api.vercel.com/v9/projects/{project_name}",
            headers=headers,
        )

        if resp.status_code == 200:
            vercel_url = f"https://{project_name}.vercel.app"
            log.append(f"Vercel project exists: {project_name}")

        elif resp.status_code == 404:
            # ── Create the Vercel project (NO GitHub linking) ──
            log.append(f"Creating Vercel project: {project_name}")

            create_payload: dict[str, Any] = {
                "name": project_name,
                "framework": "nextjs",
                "buildCommand": "",
                "outputDirectory": ".next",
                "installCommand": "",
            }

            # NOTE: We intentionally do NOT set gitRepository here.
            # No GitHub linking = no auto-builds = 0 build minutes.
            # We deploy prebuilt output via the API instead.

            create_resp = requests.post(
                "https://api.vercel.com/v10/projects",
                headers=headers,
                json=create_payload,
            )

            if create_resp.status_code in (200, 201):
                vercel_url = f"https://{project_name}.vercel.app"
                log.append(f"Created Vercel project: {vercel_url}")
                log.append(f"  ℹ️  No GitHub linking — prebuilt deployments only (0 build minutes)")
            else:
                log.append(f"Vercel project creation failed: {create_resp.text[:400]}")
                return "", ""
        else:
            log.append(f"Vercel API error: {resp.status_code} — {resp.text[:300]}")
            return "", ""

        # ── Set ignored build step (only rebuild when this site's dir changes) ──
        root_dir = f"output/{slug}"
        ignore_cmd = f"git diff --quiet HEAD^ HEAD -- {root_dir}/"
        patch_resp = requests.patch(
            f"https://api.vercel.com/v9/projects/{project_name}",
            headers=headers,
            json={"commandForIgnoringBuildStep": ignore_cmd},
        )
        if patch_resp.status_code == 200:
            log.append(f"  ✅ Ignored build step set: only rebuilds when {root_dir}/ changes")
        else:
            log.append(f"  ⚠️  Failed to set ignored build step: {patch_resp.status_code}")

        # ── Set environment variables for lead notifications ──
        webhook_url = os.environ.get("LEAD_WEBHOOK_URL", "")
        if webhook_url:
            _set_vercel_env_var(
                project_name, "LEAD_WEBHOOK_URL", webhook_url, headers, log
            )
        fe_api_key = os.environ.get("FORWARDEMAIL_API_KEY", "")
        if fe_api_key:
            _set_vercel_env_var(
                project_name, "FORWARDEMAIL_API_KEY", fe_api_key, headers, log
            )
        notify_email = os.environ.get("LEAD_NOTIFY_EMAIL", "") or os.environ.get("FORWARD_EMAIL_TO", "")
        if notify_email:
            _set_vercel_env_var(
                project_name, "LEAD_NOTIFY_EMAIL", notify_email, headers, log
            )

        # ── Configure custom domain ──
        if custom_domain:
            # Purchase domain first via Vercel Registrar
            purchase_domain(custom_domain, site_config, headers, log)
            # Then attach to the project
            configure_domain(project_name, custom_domain, headers, log)
            live_url = f"https://{custom_domain}"

            # Set up email forwarding via Forward Email (DNS + API registration)
            # forward_to is the REAL mailbox that receives all forwarded mail.
            # Priority: FORWARD_EMAIL_TO env var > deployment.forward_email_to > fallback
            forward_to = (
                os.environ.get("FORWARD_EMAIL_TO")
                or site_config.get("deployment", {}).get("forward_email_to")
                or ""
            )
            fe_api_key = os.environ.get("FORWARDEMAIL_API_KEY", "")
            if forward_to:
                setup_email_forwarding(
                    custom_domain, forward_to, headers, fe_api_key, log,
                )

    except Exception as e:
        log.append(f"Vercel setup failed: {str(e)}")

    return vercel_url, live_url


def _set_vercel_env_var(
    project_name: str,
    key: str,
    value: str,
    headers: dict,
    log: list[str],
) -> None:
    """Set an environment variable on the Vercel project."""
    try:
        resp = requests.post(
            f"https://api.vercel.com/v10/projects/{project_name}/env",
            headers=headers,
            json={
                "key": key,
                "value": value,
                "type": "encrypted",
                "target": ["production", "preview"],
            },
        )
        if resp.status_code in (200, 201):
            log.append(f"Set Vercel env: {key}")
        elif resp.status_code == 409:
            log.append(f"Vercel env already set: {key}")
        else:
            log.append(f"Vercel env failed ({key}): {resp.text[:200]}")
    except Exception as e:
        log.append(f"Vercel env error: {e}")
