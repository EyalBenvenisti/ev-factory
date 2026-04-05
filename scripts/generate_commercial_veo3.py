import os, sys, time, requests
from pathlib import Path

# Load FAL_KEY from .env
env = (Path(__file__).parent.parent / ".env").read_text()
FAL_KEY = [l.split("=",1)[1].strip() for l in env.splitlines() if l.startswith("FAL_KEY=")][0]

ENDPOINT = "https://queue.fal.run/fal-ai/veo3"
STATUS_BASE = "https://queue.fal.run/fal-ai/veo3/requests"
HEADERS = {"Authorization": f"Key {FAL_KEY}", "Content-Type": "application/json"}
OUT_DIR = Path(__file__).parent.parent / "output/minneapolis-ev-charger/commercial_veo3"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SCENES = [
    {"id": "scene_01", "prompt": "Cinematic TV commercial. A silver Tesla Model Y glides into a suburban Minneapolis driveway at golden hour. The homeowner steps out and plugs the car into a standard 120-volt wall outlet. Camera slowly zooms into the outlet. Warm amber lighting, shallow depth of field. Male voiceover says clearly: 'Most Minneapolis EV owners are charging wrong.' Ambient sounds: car door, quiet street, subtle tension."},
    {"id": "scene_02", "prompt": "Extreme macro close-up of a standard 120-volt outlet in a dark garage. The outlet flickers. Faint electrical hum. Ominous single overhead light. Male voiceover says clearly: 'A regular outlet takes over 40 hours to fully charge your car. And it can void your warranty.' Sound: low electrical buzz, warning tone."},
    {"id": "scene_03", "prompt": "Cinematic TV commercial. A white service van pulls up to a Minneapolis home on a bright morning. Derek, a confident man in his 40s wearing a dark electrician uniform and tool belt, steps out and walks toward the door. Handheld camera, low angle, warm light. Male voiceover says clearly: 'Derek Hanson. Master electrician. Over 400 EV charger installs across the Minneapolis metro.' Sound: van door, confident footsteps, birds."},
    {"id": "scene_04", "prompt": "Cinematic close-ups inside a bright clean garage. A professional electrician mounts a sleek white Level 2 EV charger to the wall. Precision hands drill, run cable, lock the unit. Shallow depth of field. Male voiceover says clearly: 'One visit. Permitted. Inspected. Done right.' Sound: drill, cable click, satisfying snap."},
    {"id": "scene_05", "prompt": "Cinematic night shot in a modern suburban garage. A white Level 2 EV charger glows soft blue on the wall. A silver Tesla is plugged in charging. A homeowner walks by with a coffee mug, smiling. Slow cinematic push-in. Male voiceover says clearly: 'Wake up to a full charge every morning. Starting under 500 dollars after Xcel Energy rebates.' Sound: quiet charger hum, warm music swell."},
    {"id": "scene_06", "prompt": "Clean professional commercial end card. White background. Bold dark text: Minneapolis EV Charger Installation. Below: Licensed, Permitted, Xcel Rebate-Eligible. Large phone number 612-400-7890. Website MinneapolisEVCharger.com. Minimal modern design, subtle fade-in. Male voiceover says clearly: 'Minneapolis EV Charger Installation. Call Derek today. Most installs booked within 3 days. 612-400-7890.' Sound: confident upbeat music sting."},
]

print(f"\n🎬 Google Veo 3 — 1080p + Native Audio Commercial")
print(f"📁 {OUT_DIR}\n")

# Submit all jobs
jobs = {}
for scene in SCENES:
    out = OUT_DIR / f"{scene['id']}.mp4"
    if out.exists():
        print(f"⏭️  {scene['id']} already exists")
        continue
    payload = {"prompt": scene["prompt"], "aspect_ratio": "16:9", "duration": "8s", "resolution": "1080p", "generate_audio": True, "auto_fix": True}
    r = requests.post(ENDPOINT, headers=HEADERS, json=payload, timeout=30)
    if r.status_code in (200, 201):
        req_id = r.json().get("request_id")
        jobs[scene["id"]] = req_id
        print(f"📤 {scene['id']} → {req_id}")
    else:
        print(f"❌ {scene['id']} failed {r.status_code}: {r.text[:150]}")
    time.sleep(2)

# Poll and download
if jobs:
    print(f"\n⏳ Polling {len(jobs)} jobs (3-6 min each)...\n")
    pending = dict(jobs)
    h = {"Authorization": f"Key {FAL_KEY}"}
    start = time.time()
    while pending and time.time() - start < 1800:
        for sid, rid in list(pending.items()):
            s = requests.get(f"{STATUS_BASE}/{rid}/status", headers=h, timeout=30).json()
            status = s.get("status","?")
            elapsed = int(time.time()-start)
            if status == "COMPLETED":
                result = requests.get(f"{STATUS_BASE}/{rid}", headers=h, timeout=30).json()
                url = result.get("video",{}).get("url")
                if url:
                    out = OUT_DIR / f"{sid}.mp4"
                    out.write_bytes(requests.get(url, timeout=300).content)
                    print(f"✅ {sid} downloaded ({out.stat().st_size/1024/1024:.1f} MB)")
                else:
                    print(f"❌ {sid} no URL: {result}")
                del pending[sid]
            elif status in ("FAILED","CANCELLED"):
                print(f"❌ {sid} {status}: {s.get('error','')}")
                del pending[sid]
            else:
                print(f"⏳ {sid}: {status} ({elapsed}s)")
        if pending:
            time.sleep(20)

print("\n✅ Final files:")
for f in sorted(OUT_DIR.iterdir()):
    print(f"  {f.name}  {f.stat().st_size/1024/1024:.1f} MB")
