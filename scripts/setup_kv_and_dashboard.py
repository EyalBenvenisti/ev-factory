#!/usr/bin/env python3
"""
setup_kv_and_dashboard.py

Run this script AFTER you have created a free Upstash Redis database and have
the two connection env vars. The script will:

  1. Add KV_REST_API_URL + KV_REST_API_TOKEN to all EV charger Vercel projects
  2. Create Vercel project "ev-leads-dashboard" (if not exists)
  3. Add all required env vars to the dashboard project
  4. Build + deploy the dashboard to Vercel

Usage:
  KV_REST_API_URL="https://..." KV_REST_API_TOKEN="AX..." python3 scripts/setup_kv_and_dashboard.py

Or set them in your .env file first, then:
  source .env && python3 scripts/setup_kv_and_dashboard.py
"""

import json
import os
import subprocess
import sys
import urllib.request
import urllib.error
from pathlib import Path

TOKEN = os.environ.get("VERCEL_TOKEN", "")  # Set VERCEL_TOKEN env var
KV_REST_API_URL = os.environ.get("KV_REST_API_URL", "")
KV_REST_API_TOKEN = os.environ.get("KV_REST_API_TOKEN", "")
DASHBOARD_PASSWORD = os.environ.get("DASHBOARD_PASSWORD", "ev-leads-2026")
GITHUB_REPO = os.environ.get("GITHUB_REPO", "EyalBenvenisti/EVFactory")
DASHBOARD_DIR = Path(__file__).parent.parent / "dashboard"

HEADERS = {
    "Authorization": f"Bearer {TOKEN}",
    "Content-Type": "application/json",
}

EV_PROJECTS = {
    "minneapolis-ev-charger": "prj_8OCxjR363JHxFcH0xjswurRAHiiC",
}


def api(method, path, body=None):
    url = f"https://api.vercel.com{path}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers=HEADERS, method=method)
    try:
        with urllib.request.urlopen(req) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        err_body = e.read().decode()
        try:
            return json.loads(err_body)
        except Exception:
            return {"error": {"message": err_body}}


def add_env_vars(project_id, project_name, env_vars):
    existing = api("GET", f"/v9/projects/{project_id}/env")
    existing_map = {e["key"]: e["id"] for e in existing.get("envs", [])}
    added, updated = [], []
    for ev in env_vars:
        key = ev["key"]
        if key in existing_map:
            api("PATCH", f"/v9/projects/{project_id}/env/{existing_map[key]}",
                {"value": ev["value"], "target": ev["target"], "type": ev["type"]})
            updated.append(key)
        else:
            api("POST", f"/v9/projects/{project_id}/env", ev)
            added.append(key)
    if updated:
        print(f"    ↺ Updated : {', '.join(updated)}")
    if added:
        print(f"    ✓ Added   : {', '.join(added)}")
    else:
        print(f"    ✓ Done on {project_name}")


# ── Validate ──────────────────────────────────────────────────────────────────
if not KV_REST_API_URL or not KV_REST_API_TOKEN:
    print("""
╔══════════════════════════════════════════════════════════════════════╗
║  ACTION REQUIRED: Create a free Upstash Redis database first        ║
║                                                                      ║
║  1. Go to https://console.upstash.com/redis                         ║
║  2. Click "Create Database"                                          ║
║     Name: ev-leads-kv    Region: US-East-1    Type: Regional        ║
║  3. After creation, open the DB → "REST API" tab                    ║
║  4. Copy:                                                            ║
║       UPSTASH_REDIS_REST_URL   → use as KV_REST_API_URL             ║
║       UPSTASH_REDIS_REST_TOKEN → use as KV_REST_API_TOKEN           ║
║                                                                      ║
║  Then run:                                                           ║
║    KV_REST_API_URL="https://..." \\                                  ║
║    KV_REST_API_TOKEN="AX..." \\                                      ║
║    python3 scripts/setup_kv_and_dashboard.py                        ║
╚══════════════════════════════════════════════════════════════════════╝
""")
    sys.exit(1)

print(f"\n✓ KV_REST_API_URL:   {KV_REST_API_URL[:50]}...")
print(f"✓ KV_REST_API_TOKEN: {KV_REST_API_TOKEN[:20]}...")

kv_env = [
    {"key": "KV_REST_API_URL",   "value": KV_REST_API_URL,   "target": ["production","preview"], "type": "plain"},
    {"key": "KV_REST_API_TOKEN", "value": KV_REST_API_TOKEN, "target": ["production","preview"], "type": "encrypted"},
]

# ── Step 1: Add KV vars to EV sites ──────────────────────────────────────────
print(f"\n[1/4] Adding KV env vars to {len(EV_PROJECTS)} EV site(s)...")
for name, pid in EV_PROJECTS.items():
    print(f"  → {name}")
    add_env_vars(pid, name, kv_env)

# ── Step 2: Create dashboard project ─────────────────────────────────────────
print("\n[2/4] Creating 'ev-leads-dashboard' Vercel project...")
existing = api("GET", "/v9/projects?search=ev-leads-dashboard")
dashboard_id = None
for p in existing.get("projects", []):
    if p["name"] == "ev-leads-dashboard":
        dashboard_id = p["id"]
        print(f"  ✓ Already exists: {dashboard_id}")
        break

if not dashboard_id:
    res = api("POST", "/v9/projects", {
        "name": "ev-leads-dashboard",
        "framework": "nextjs",
        "rootDirectory": "dashboard",
        "buildCommand": "npm run build",
        "installCommand": "npm install",
        # No gitRepository — deploy via direct upload like the other EV sites
    })
    if "id" in res:
        dashboard_id = res["id"]
        print(f"  ✓ Created: {dashboard_id}")
    else:
        print(f"  ✗ Failed: {res.get('error', res)}")
        sys.exit(1)

# ── Step 3: Add env vars to dashboard ────────────────────────────────────────
print("\n[3/4] Adding env vars to dashboard project...")
add_env_vars(dashboard_id, "ev-leads-dashboard", [
    {"key": "KV_REST_API_URL",      "value": KV_REST_API_URL,      "target": ["production","preview","development"], "type": "plain"},
    {"key": "KV_REST_API_TOKEN",    "value": KV_REST_API_TOKEN,    "target": ["production","preview","development"], "type": "encrypted"},
    {"key": "DASHBOARD_PASSWORD",   "value": DASHBOARD_PASSWORD,   "target": ["production","preview","development"], "type": "encrypted"},
])

# ── Step 4: Deploy dashboard ──────────────────────────────────────────────────
print("\n[4/4] Building and deploying dashboard to Vercel...")

print("  → npm run build...")
build = subprocess.run(["npm", "run", "build"], cwd=str(DASHBOARD_DIR), capture_output=True, text=True)
if build.returncode != 0:
    print(f"  ✗ Build failed:\n{build.stderr[-500:]}")
    sys.exit(1)
print("  ✓ Build OK")

print("  → Deploying (vercel --prod)...")
import shutil
# Write .vercel/project.json to pre-link to the project we just created
vercel_link_dir = DASHBOARD_DIR / ".vercel"
vercel_link_dir.mkdir(exist_ok=True)
(vercel_link_dir / "project.json").write_text(
    json.dumps({"projectId": dashboard_id, "orgId": "SpASJ2q3Gg4gadGN7riPeInb"})
)

deploy = subprocess.run(
    ["npx", "vercel", "--token", TOKEN, "--yes", "--prod"],
    cwd=str(DASHBOARD_DIR),
    capture_output=True,
    text=True,
)
if deploy.returncode == 0:
    url = [l for l in deploy.stdout.strip().split("\n") if l.startswith("https://")]
    url = url[-1] if url else deploy.stdout.strip().split("\n")[-1]
    print(f"  ✓ Live at: {url}")
else:
    print(f"  ✗ Deploy failed:\n{deploy.stderr[-600:]}")
    sys.exit(1)

# ── Save to .env ──────────────────────────────────────────────────────────────
env_path = Path(__file__).parent.parent / ".env"
env_content = env_path.read_text() if env_path.exists() else ""
new_lines = []
if "KV_REST_API_URL" not in env_content:
    new_lines.append(f"KV_REST_API_URL={KV_REST_API_URL}")
if "KV_REST_API_TOKEN" not in env_content:
    new_lines.append(f"KV_REST_API_TOKEN={KV_REST_API_TOKEN}")
if "DASHBOARD_PASSWORD" not in env_content:
    new_lines.append(f"DASHBOARD_PASSWORD={DASHBOARD_PASSWORD}")
if new_lines:
    with env_path.open("a") as f:
        f.write("\n" + "\n".join(new_lines) + "\n")
    print(f"\n  ✓ Saved {len(new_lines)} new var(s) to .env")

print(f"""
╔══════════════════════════════════════════════════════════════╗
║  ✅  All done!                                               ║
╠══════════════════════════════════════════════════════════════╣
║  Dashboard : {url:<48} ║
║  Password  : {DASHBOARD_PASSWORD:<48} ║
╠══════════════════════════════════════════════════════════════╣
║  Next: redeploy minneapolis-ev-charger to activate KV writes ║
╚══════════════════════════════════════════════════════════════╝
""")
