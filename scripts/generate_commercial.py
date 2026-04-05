#!/usr/bin/env python3
"""
generate_commercial.py

Generates a full 30-second EV commercial for a given site JSON:
  1. Generates voiceover lines via ElevenLabs (MP3 per scene)
  2. Generates video clips via LTX Video on fal.ai (MP4 per scene)
  3. Downloads all assets into output/<site_slug>/commercial/

Usage:
    PYTHONPATH=. python scripts/generate_commercial.py --site input/sites/minneapolis-ev-charger.json
"""

import argparse
import json
import os
import sys
import time
import requests
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

FAL_KEY = os.getenv("FAL_KEY")
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")

# ElevenLabs voice — Adam (trustworthy, authoritative local service tone)
ELEVENLABS_VOICE_ID = "pNInz6obpgDQGcFmaJgB"  # Adam
ELEVENLABS_MODEL = "eleven_multilingual_v2"

# fal.ai Veo 3 endpoint
FAL_ENDPOINT = "https://queue.fal.run/fal-ai/veo3"
FAL_STATUS_BASE = "https://queue.fal.run/fal-ai/veo3/requests"

# ---------------------------------------------------------------------------
# Scene definitions — built from Minneapolis EV Charger site data
# ---------------------------------------------------------------------------
SCENES = [
    {
        "id": "scene_01",
        "vo": "Most Minneapolis EV owners are charging wrong.",
        "video_prompt": (
            "Cinematic commercial shot. A silver Tesla Model Y pulls smoothly into a clean suburban "
            "Minneapolis driveway at golden hour. The homeowner steps out confidently, walks into the "
            "garage, and plugs the car into a standard 120-volt wall outlet. The camera slowly zooms "
            "into the outlet. Sound of car engine stopping, footsteps, and the click of the plug. "
            "Warm amber cinematic lighting, shallow depth of field, slow motion. "
            "Professional TV commercial quality, photorealistic, 1080p."
        ),
    },
    {
        "id": "scene_02",
        "vo": "A regular outlet takes over forty hours to fully charge your car — and it can void your warranty.",
        "video_prompt": (
            "Extreme close-up macro shot of a standard 120-volt wall outlet in a garage. "
            "The plug is inserted and the outlet flickers with a subtle electrical hum. "
            "Heat shimmer rises slightly around the connection. A faint burning smell implied "
            "through visual cues — slightly discolored plastic. Single overhead work light, "
            "dark moody atmosphere. Sound of electrical buzzing and hum. "
            "Cinematic macro lens, ominous tone, photorealistic, TV commercial quality."
        ),
    },
    {
        "id": "scene_03",
        "vo": "Derek Hanson. Master electrician. Over four hundred EV charger installs across the Minneapolis metro.",
        "video_prompt": (
            "A clean white service van with 'Licensed Electrician' lettering pulls up to a "
            "beautiful suburban home in Minneapolis on a bright morning. A confident, professional "
            "man in his forties wearing a dark navy uniform and tool belt steps out, smiles, "
            "and walks toward the front door carrying a equipment case. "
            "Sound of van door closing, birds chirping, footsteps on driveway. "
            "Handheld camera, slightly low angle, warm golden morning light. "
            "Professional TV commercial quality, photorealistic, 1080p."
        ),
    },
    {
        "id": "scene_04",
        "vo": "One visit. Permitted. Inspected. Done right.",
        "video_prompt": (
            "A professional electrician in a dark navy uniform installs a sleek white Level 2 "
            "EV charger onto a clean white garage wall. Close-up shots of his skilled hands "
            "drilling mounting brackets, running clean electrical cable, and snapping the charger "
            "unit into place. He steps back and nods with satisfaction. "
            "Sound of power drill, clicking hardware, professional ambient garage sounds. "
            "Bright white garage interior, cinematic close-ups, shallow depth of field. "
            "Professional TV commercial quality, photorealistic, 1080p."
        ),
    },
    {
        "id": "scene_05",
        "vo": "Wake up to a full charge every morning. Starting under five hundred dollars after Xcel Energy rebates.",
        "video_prompt": (
            "A modern clean garage at night. A sleek white Level 2 EV charger mounted on the wall "
            "glows with a soft blue LED ring. A silver Tesla Model Y is plugged in and charging. "
            "A homeowner in casual clothes walks through the garage holding a coffee mug, "
            "glances at the charger, smiles with quiet satisfaction, and continues inside. "
            "Sound of soft ambient hum of charging, footsteps, morning ambiance. "
            "Cool blue LED glow, cinematic slow push-in, warm practical lighting in background. "
            "Professional TV commercial quality, photorealistic, 1080p."
        ),
    },
    {
        "id": "scene_06",
        "vo": (
            "Minneapolis EV Charger Installation. Licensed. Permitted. Xcel rebate eligible. "
            "Call Derek today — most installs booked within three days. "
            "Six one two, four hundred, seven eight nine zero."
        ),
        "video_prompt": (
            "Clean professional TV commercial end card. Crisp white background. "
            "Bold dark text fades in: 'Minneapolis EV Charger Installation'. "
            "Below: 'Licensed · Permitted · Xcel Rebate-Eligible'. "
            "Large phone number appears: '(612) 400-7890'. "
            "Small website URL below: 'MinneapolisEVCharger.com'. "
            "A small EV charger logo icon pulses with blue glow. "
            "Clean minimal motion graphics, professional corporate advertisement style. "
            "Sound of a confident single piano note. Photorealistic render, 1080p."
        ),
    },
]


# ---------------------------------------------------------------------------
# ElevenLabs voiceover
# ---------------------------------------------------------------------------
def generate_voiceover(text: str, output_path: Path) -> bool:
    """Generate a single voiceover MP3 via ElevenLabs."""
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{ELEVENLABS_VOICE_ID}"
    headers = {
        "xi-api-key": ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
    }
    payload = {
        "text": text,
        "model_id": ELEVENLABS_MODEL,
        "voice_settings": {
            "stability": 0.6,
            "similarity_boost": 0.8,
            "style": 0.2,
            "use_speaker_boost": True,
        },
    }
    resp = requests.post(url, headers=headers, json=payload, timeout=60)
    if resp.status_code == 200:
        output_path.write_bytes(resp.content)
        print(f"  ✅ Voiceover saved: {output_path.name}")
        return True
    else:
        print(f"  ❌ ElevenLabs error {resp.status_code}: {resp.text[:200]}")
        return False


# ---------------------------------------------------------------------------
# LTX Video via fal.ai
# ---------------------------------------------------------------------------
def submit_video_job(prompt: str) -> str | None:
    """Submit a video generation job and return request_id."""
    headers = {
        "Authorization": f"Key {FAL_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "prompt": prompt,
        "aspect_ratio": "16:9",
        "duration": "8s",
        "resolution": "1080p",
        "generate_audio": True,
        "safety_tolerance": "4",
    }
    resp = requests.post(FAL_ENDPOINT, headers=headers, json=payload, timeout=30)
    if resp.status_code in (200, 201):
        data = resp.json()
        request_id = data.get("request_id")
        print(f"  📤 Job submitted: {request_id}")
        return request_id
    else:
        print(f"  ❌ Submit error {resp.status_code}: {resp.text[:300]}")
        return None


def poll_video_job(request_id: str, timeout: int = 600) -> str | None:
    """Poll until the job completes and return the video URL."""
    headers = {"Authorization": f"Key {FAL_KEY}"}
    status_url = f"{FAL_STATUS_BASE}/{request_id}/status"
    result_url = f"{FAL_STATUS_BASE}/{request_id}"
    start = time.time()

    while time.time() - start < timeout:
        resp = requests.get(status_url, headers=headers, timeout=30)
        if resp.status_code != 200:
            print(f"  ❌ Poll error {resp.status_code}: {resp.text[:100]}")
            time.sleep(10)
            continue

        data = resp.json()
        status = data.get("status", "")

        if status == "COMPLETED":
            # Fetch the actual result
            result_resp = requests.get(result_url, headers=headers, timeout=30)
            result_data = result_resp.json()
            video_url = result_data.get("video", {}).get("url")
            if video_url:
                print(f"  ✅ Video ready: {video_url[:60]}...")
                return video_url
            else:
                print(f"  ❌ Completed but no video URL: {result_data}")
                return None
        elif status in ("FAILED", "CANCELLED"):
            print(f"  ❌ Job {status}: {data.get('error', 'unknown error')}")
            return None
        else:
            elapsed = int(time.time() - start)
            print(f"  ⏳ Status: {status} ({elapsed}s elapsed) — waiting 15s...")
            time.sleep(15)

    print(f"  ❌ Timeout after {timeout}s")
    return None


def download_video(url: str, output_path: Path) -> bool:
    """Download a video file from URL."""
    resp = requests.get(url, timeout=120, stream=True)
    if resp.status_code == 200:
        output_path.write_bytes(resp.content)
        size_mb = output_path.stat().st_size / 1024 / 1024
        print(f"  💾 Downloaded: {output_path.name} ({size_mb:.1f} MB)")
        return True
    else:
        print(f"  ❌ Download error {resp.status_code}")
        return False


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main():
    parser = argparse.ArgumentParser(description="Generate AI commercial for an EV site")
    parser.add_argument("--site", required=True, help="Path to site JSON file")
    parser.add_argument("--skip-video", action="store_true", help="Skip video generation (VO only)")
    parser.add_argument("--skip-vo", action="store_true", help="Skip voiceover generation")
    args = parser.parse_args()

    # Load site config
    site_path = Path(args.site)
    if not site_path.exists():
        print(f"❌ Site file not found: {site_path}")
        sys.exit(1)
    site = json.loads(site_path.read_text())
    slug = site["site_slug"]

    # Output directory
    out_dir = Path("output") / slug / "commercial"
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"\n🎬 Generating commercial for: {site['business']['name']}")
    print(f"📁 Output: {out_dir}\n")

    # Validate keys
    if not args.skip_vo and not ELEVENLABS_API_KEY:
        print("❌ ELEVENLABS_API_KEY not set in .env")
        sys.exit(1)
    if not args.skip_video and not FAL_KEY:
        print("❌ FAL_KEY not set in .env")
        sys.exit(1)

    results = []

    # --- Step 1: Submit all video jobs first (async) ---
    video_job_ids = {}
    if not args.skip_video:
        print("=" * 50)
        print("📤 STEP 1: Submitting video generation jobs...")
        print("=" * 50)
        for scene in SCENES:
            print(f"\n🎥 {scene['id']} — submitting...")
            vid_path = out_dir / f"{scene['id']}_video.mp4"
            if vid_path.exists():
                print(f"  ⏭️  Already exists, skipping")
                continue
            job_id = submit_video_job(scene["video_prompt"])
            if job_id:
                video_job_ids[scene["id"]] = job_id
            time.sleep(2)  # brief pause between submissions

    # --- Step 2: Generate voiceovers while videos are processing ---
    if not args.skip_vo:
        print("\n" + "=" * 50)
        print("🗣️  STEP 2: Generating voiceovers...")
        print("=" * 50)
        for scene in SCENES:
            print(f"\n🎙️  {scene['id']} — voiceover...")
            vo_path = out_dir / f"{scene['id']}_vo.mp3"
            if vo_path.exists():
                print(f"  ⏭️  Already exists, skipping")
                continue
            generate_voiceover(scene["vo"], vo_path)
            time.sleep(1)

    # --- Step 3: Poll and download videos ---
    if not args.skip_video and video_job_ids:
        print("\n" + "=" * 50)
        print("⏳ STEP 3: Waiting for videos and downloading...")
        print("=" * 50)
        for scene in SCENES:
            if scene["id"] not in video_job_ids:
                continue
            print(f"\n🎬 {scene['id']} — polling...")
            job_id = video_job_ids[scene["id"]]
            vid_path = out_dir / f"{scene['id']}_video.mp4"
            video_url = poll_video_job(job_id)
            if video_url:
                download_video(video_url, vid_path)
                results.append({"scene": scene["id"], "video": str(vid_path)})

    # --- Summary ---
    print("\n" + "=" * 50)
    print("✅ DONE — Commercial assets saved:")
    print("=" * 50)
    for f in sorted(out_dir.iterdir()):
        size = f.stat().st_size / 1024
        print(f"  {f.name:40s}  {size:8.1f} KB")

    print(f"\n📁 All files in: {out_dir.resolve()}")
    print("\n📋 Next step: Import the scene MP4s + VO MP3s into LTX Studio")
    print("   Timeline editor → sequence scenes → add music → export 1080p")


if __name__ == "__main__":
    main()
