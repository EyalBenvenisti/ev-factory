"""
Node 2.5 — Image Generator (Imagen 4 primary / Gemini 3.1 Flash Image fallback)

Generates commercial-quality, empathy-driven EV charger installation images
for hero sections and service pages.

Images are cached in input/generated-images/{site_slug}/ so re-runs are free.
"""

from __future__ import annotations

import io
import json
import os
import time
from pathlib import Path

from src.state import GraphState


# ── Model constants ──────────────────────────────────────────────────────────

IMAGEN4_MODEL        = "imagen-4.0-generate-001"
GEMINI31_IMAGE_MODEL = "gemini-3.1-flash-image-preview"


# ── Per-service prompt library ───────────────────────────────────────────────

def _build_prompts(city: str, state_abbr: str) -> dict[str, str]:
    """
    Return a dict of service_slug -> Imagen prompt.
    Each prompt is empathy-driven, commercial photography style,
    NO text/typography anywhere in the image.
    """
    base = (
        "Commercial lifestyle photography, photorealistic, 16:9 landscape, "
        "Canon R5, 35mm lens, f/2.8, warm natural light. "
        "CRITICAL: absolutely zero text, letters, numbers, labels, logos, "
        "watermarks, or overlays anywhere in the image. Pure photograph only."
    )

    return {
        "home-ev-charger-installation": (
            f"A friendly licensed electrician in plain dark work pants and a solid-color t-shirt kneeling "
            f"beside a modern Level 2 EV wall charger mounted in a tidy suburban "
            f"garage in {city}, {state_abbr}. A white Tesla Model Y is plugged in "
            f"and charging. The garage is organized, well-lit with warm overhead "
            f"lighting. The electrician is smiling warmly at the homeowner — a "
            f"young couple standing nearby looking relieved and happy. "
            f"Mood: professional expertise meets friendly neighborhood service. {base}"
        ),
        "tesla-wall-connector-installation": (
            f"Close-up hero shot of a Tesla Wall Connector Gen 3 mounted flush "
            f"on a painted white garage wall, cable neatly coiled, plugged into "
            f"a red Tesla Model 3. Clean two-car garage with epoxy floors and "
            f"soft LED lighting. Low-angle perspective emphasizing the premium "
            f"hardware. Dusk exterior visible through garage window. "
            f"Mood: premium, precise, aspirational. {base}"
        ),
        "panel-upgrade-for-ev-charger": (
            f"A licensed electrician in safety glasses and a plain solid-color work shirt "
            f"standing confidently in front of an open modern 200-amp residential "
            f"electrical panel, holding a clipboard. Expression of calm competence. "
            f"Soft residential hallway in background. The panel wiring is clean "
            f"and organized — craftsmanship is visible. "
            f"Mood: trustworthy expert, everything done right. {base}"
        ),
        "ev-charger-permit-and-inspection": (
            f"A city building inspector in a hard hat shaking hands with a "
            f"homeowner outside a suburban {city} home. A freshly installed "
            f"Level 2 charger is visible on the garage wall behind them. Both "
            f"are smiling — the job passed inspection. Autumn Minnesota light, "
            f"warm golden hour. "
            f"Mood: official approval, peace of mind, done properly. {base}"
        ),
        "ev-charger-repair-service": (
            f"A focused male technician in a plain solid-color work shirt using a diagnostic "
            f"tablet connected to a wall-mounted EV charger inside a clean garage. "
            f"The technician's posture is calm and expert — like a doctor with a "
            f"patient. Slightly cool LED workshop lighting. "
            f"Mood: precision diagnostics, trustworthy repair, problem solved. {base}"
        ),
        "ev-readiness-inspection": (
            f"A friendly electrician standing in the doorway of a homeowner's "
            f"garage, holding a clipboard with an inspection report. A middle-aged "
            f"couple stands beside him — they look relieved and excited having just "
            f"learned their home is EV-ready. Natural daylight from the open garage "
            f"door. "
            f"Mood: empathy, discovery, consultative warmth. {base}"
        ),
        "rebate-and-utility-program-assistance": (
            f"A smiling homeowner at a bright kitchen table looking at her laptop "
            f"showing a rebate confirmation screen. On the table is an EV charger "
            f"receipt and a check. Beside her, a project manager in a plain solid-color polo "
            f"points at the screen with a smile. Warm natural kitchen light. "
            f"Mood: financial relief, expert help, money saved. {base}"
        ),
        "commercial-ev-charging-stations": (
            f"Wide shot of a modern office building parking structure with a row "
            f"of 4 commercial Level 2 EV charging stations. Three electric vehicles "
            f"— a Tesla, a Rivian, and a Hyundai Ioniq — are plugged in. Blue LED "
            f"ambient lighting. An electrician in a hard hat reviews plans on a "
            f"tablet. "
            f"Mood: scale, professionalism, future of workplace. {base}"
        ),
        "hyundai-kia-ev-charger-installation": (
            f"A Hyundai IONIQ 6 in silver parked in a modern home garage, plugged "
            f"into a newly installed ChargePoint Home Flex wall charger. An "
            f"electrician stands nearby smiling at a young couple who are clearly "
            f"pleased. Warm residential lighting, clean garage. "
            f"Mood: brand-specific expertise, happy customer, great result. {base}"
        ),
        "managed-and-smart-charging-controls": (
            f"A homeowner's hand holding a smartphone showing a smart EV charging "
            f"schedule app with green energy bars and cost savings. In the blurred "
            f"background, a modern home garage with a smart Level 2 charger glowing "
            f"blue-green. Clean white and emerald color palette. "
            f"Mood: intelligent tech, control, savings. {base}"
        ),
        "multifamily-and-hoa-ev-charging": (
            f"Wide shot of a clean apartment complex parking lot with a row of "
            f"dual-port EV charging stations along a curb island. Several tenants "
            f"plug in their vehicles — diverse, relaxed, happy. HOA building in "
            f"background. Bright daylight, suburban Minnesota. "
            f"Mood: community, convenience, shared benefit. {base}"
        ),
        "rv-and-high-power-outlet-installation": (
            f"A licensed electrician in a plain solid-color work shirt installing "
            f"a heavy-duty 50-amp NEMA 14-50 outlet on the exterior wall of a "
            f"suburban {city} garage. A large white RV is parked in the driveway "
            f"beside the house. The homeowner, a middle-aged man in a flannel "
            f"shirt, watches with a satisfied smile. "
            f"Mood: adventure ready, power upgrade complete, outdoor lifestyle. {base}"
        ),
        "two-ev-household-dual-charger": (
            f"A two-car garage with two different EVs side by side — a blue Ford "
            f"Mustang Mach-E on the left and a white Rivian R1T on the right — "
            f"each plugged into their own dedicated Level 2 wall charger mounted "
            f"on the back wall. Clean epoxy floor, warm LED lighting, organized "
            f"garage with bikes hanging on the wall. No people visible, hero "
            f"product shot. "
            f"Mood: modern dual-EV household, perfectly organized, premium setup. {base}"
        ),
        "ford-f150-lightning-charger-installation": (
            f"A Ford F-150 Lightning in Antimatter Blue parked in a spacious "
            f"suburban garage, plugged into a Ford Connected Charge Station mounted "
            f"on the wall. An electrician in a plain dark work shirt stands to the "
            f"right side of the frame, just finished mounting the charger, tools "
            f"in hand, smiling with quiet pride. Warm garage lighting. "
            f"Mood: truck-owner confidence, capable install, American home. {base}"
        ),
        # Generic fallback for any unlisted service
        "_default": (
            f"A professional EVITP-certified electrician performing EV charger "
            f"installation work in a clean well-lit garage in {city}, {state_abbr}. "
            f"The work looks expert, safe, and code-compliant. A homeowner watches "
            f"approvingly in the background. "
            f"Mood: competent, trustworthy, friendly. {base}"
        ),
    }


# ── Hero image prompts (homepage + blog pages) ───────────────────────────────

def _build_hero_prompts(city: str, state_abbr: str) -> dict[str, str]:
    """Prompts for the main homepage hero and blog hero images."""
    base = (
        "Commercial lifestyle photography, photorealistic, 16:9 landscape, "
        "Canon R5, 35mm lens, f/2.4, warm and inviting light. "
        "CRITICAL: absolutely zero text, letters, numbers, labels, logos, "
        "watermarks, or overlays. Pure photograph only."
    )
    return {
        "hero-home": (
            f"An excited homeowner couple standing in their {city} garage beside "
            f"a brand-new Level 2 EV charger, their electric car plugged in behind "
            f"them. The husband has his arm around his wife; both are beaming. "
            f"A professional electrician in plain work clothes shakes the husband's hand. "
            f"Late afternoon golden light, tidy suburban garage, American dream. "
            f"Mood: life upgraded, proud EV ownership, job well done. {base}"
        ),
        "hero-blog-cost": (
            f"A homeowner reviewing a clean printed quote for EV charger "
            f"installation at their kitchen table, smiling at how affordable it "
            f"looks. An Xcel Energy rebate envelope is visible beside the paper. "
            f"Warm morning kitchen light. "
            f"Mood: pleasant surprise, financial clarity, smart investment. {base}"
        ),
        "hero-blog-winter": (
            f"A frost-covered white EV plugged into a Level 2 charger in a snowy "
            f"{city} residential driveway at dawn. The charge indicator glows green. "
            f"Warm orange porch light contrasts cold blue morning air. "
            f"Mood: preparedness, warmth against Minnesota winter, peace of mind. {base}"
        ),
        "hero-blog-permit": (
            f"Close-up of a freshly signed building permit document on a clipboard "
            f"resting on the hood of an electric vehicle in a sunny driveway. "
            f"In the soft background, a newly installed Level 2 EV wall charger "
            f"is visible on the garage wall. Warm Minnesota afternoon light, "
            f"selective focus on the permit document. "
            f"Mood: done right, officially approved, nothing left to worry about. {base}"
        ),
        "hero-blog-rebate": (
            f"Close-up of a hand holding a rebate check beside a newly installed "
            f"EV wall charger, shallow depth of field, warm light. "
            f"Mood: reward for smart decision, money saved. {base}"
        ),
    }


# ── Carousel prompts (16 local installation photos, 1:1 square) ──────────────

def _build_carousel_prompts(city: str, state_abbr: str) -> list[tuple[str, str]]:
    """
    16 square-format photorealistic car-focused charging scenes for the carousel.
    Every image foregrounds a specific car make/model plugged into its charging station.
    Gemini 3.1 Flash Image is used as primary generator for these.
    NO text, labels, or overlays in any image.
    """
    base = (
        "Photorealistic automotive photography, square format, shallow depth of field, "
        "beautiful natural or warm garage light. The car and charging station are the "
        "clear hero subjects — sharp, centered, well-lit. "
        "CRITICAL: absolutely zero text, letters, numbers, labels, logos, "
        "watermarks, or overlays anywhere in the image. Pure photograph only."
    )
    return [
        ("Tesla Model 3 — Wall Connector",        f"Pearl white Tesla Model 3 plugged into a Tesla Wall Connector Gen 3 mounted on a clean white garage wall. Charging cable arcs gracefully from car to charger. Epoxy floor, soft LED overhead light. Car fills left 2/3 of frame, charger on wall right. {base}"),
        ("Tesla Model Y — Wall Connector",         f"Midnight Silver Tesla Model Y SUV plugged into a Tesla Wall Connector Gen 3 in a modern two-car garage. Charge port glowing blue, cable neatly draped. Low angle hero shot emphasizing both the vehicle and the charger. Warm amber lighting. {base}"),
        ("Ford F-150 Lightning — Level 2",         f"Antimatter Blue Ford F-150 Lightning pickup truck plugged into a Ford Connected Charge Station mounted on the back wall of a spacious garage. Truck dominates the frame. Charging cable runs from the wall charger to the truck's front charge port. Bright daylight, clean concrete floor. {base}"),
        ("Rivian R1T — ChargePoint Home Flex",     f"Forest green Rivian R1T electric pickup plugged into a ChargePoint Home Flex wall charger in a modern garage. Charging cable connects the charger to the truck's rear charge port. The Rivian's distinctive design fills the frame. Warm tungsten garage light. {base}"),
        ("Hyundai IONIQ 6 — JuiceBox 48",          f"Cyber Gray Hyundai IONIQ 6 aerodynamic sedan plugged into a JuiceBox 48 wall charger in a clean residential garage. Cable runs from wall unit to the car's CCS port. Sleek car profile is the focal point. Soft evening LED light. {base}"),
        ("Hyundai IONIQ 5 — Emporia Level 2",      f"Gravity Gold Hyundai IONIQ 5 crossover plugged into an Emporia Level 2 EV charger on a white garage wall. Square-body IONIQ 5 fills the frame, charging cable drooping gently. Afternoon light streams through garage door gap. {base}"),
        ("Kia EV6 — Wallbox Pulsar Plus",          f"Snow White Pearl Kia EV6 GT-Line plugged into a Wallbox Pulsar Plus charger in a tidy suburban garage. Car's sporty roofline prominent. Charging cable connects to driver-side CCS port. Crisp white walls, warm overhead light. {base}"),
        ("Chevrolet Bolt EV — Level 2 Outlet",     f"Oasis Blue Chevrolet Bolt EV hatchback plugged into a Level 2 NEMA 14-50 wall outlet with a portable EVSE in a home garage. Car centered in frame, charging cord running to the rear port. Natural light, tidy garage. {base}"),
        ("BMW iX — BMW Wallbox",                   f"Mineral White BMW iX SAV plugged into a BMW Wallbox Pro charger on a light gray garage wall. Premium vehicle fills the frame, charge port flap open, cable connected. Studio-quality garage lighting. {base}"),
        ("Mercedes EQS — Mercedes Wallbox",        f"Obsidian Black Mercedes EQS luxury sedan plugged into a Mercedes-Benz Home Charger on a dark accent wall inside a luxury garage. Elegant car silhouette dominates frame. Warm recessed lighting overhead. {base}"),
        ("Volvo XC40 Recharge — Eaton Level 2",   f"Fjord Blue Volvo XC40 Recharge compact SUV plugged into an Eaton Level 2 wall charger in a {city} attached garage. Scandinavian-clean aesthetic. Cable connects to rear charge port. Soft morning light. {base}"),
        ("Audi Q4 e-tron — Bosch Level 2",         f"Navarra Blue Audi Q4 e-tron plugged into a Bosch Level 2 EV charger mounted on a white garage wall. Audi's angular body lines are prominent. Charging cable hangs from wall unit to the car. Bright overhead LEDs, epoxy floor. {base}"),
        ("Volkswagen ID.4 — Electrify Home",       f"Dusk Blue Volkswagen ID.4 crossover plugged into an Electrify Home Level 2 charger in a suburban garage. VW's rounded body fills the frame, cable connects to the rear charge port. Afternoon light, clean garage. {base}"),
        ("Porsche Taycan — Porsche Home Charger",  f"Frozen Berry Metallic Porsche Taycan sport sedan plugged into a Porsche Home Energy Manager charger on a sleek dark gray garage wall. Sports car crouches low, charge port open, premium cable connected. Dramatic low-key lighting. {base}"),
        ("Lucid Air — Lucid Connected Home",       f"Stellar White Lucid Air Grand Touring luxury sedan plugged into a Lucid Connected Home Charging system on a white wall in an ultra-modern garage. Long elegant body fills frame, charging cable curves gracefully. Soft gallery-style lighting. {base}"),
        ("Jeep Wrangler 4xe — Level 2 PHEV",       f"Hydro Blue Jeep Wrangler 4xe plug-in hybrid plugged into a Level 2 Clipper Creek charger mounted on an exterior brick wall of a {city} home. Rugged SUV dominates frame, charging cable runs from wall to driver-door port. Golden afternoon light. {base}"),
    ]


# ── Imagen 4 generation ───────────────────────────────────────────────────────

def _generate_imagen4(client, prompt: str, output_path: Path) -> bool:
    """Generate one image with Imagen 4. Returns True on success."""
    from google.genai import types

    try:
        resp = client.models.generate_images(
            model=IMAGEN4_MODEL,
            prompt=prompt,
            config=types.GenerateImagesConfig(
                number_of_images=1,
                aspect_ratio="16:9",
                output_mime_type="image/jpeg",
            ),
        )
        if resp.generated_images:
            img_bytes = resp.generated_images[0].image.image_bytes
            output_path.parent.mkdir(parents=True, exist_ok=True)
            output_path.write_bytes(img_bytes)
            return True
        return False
    except Exception as e:
        print(f"    Imagen 4 error: {e}")
        return False


# ── Gemini 3.1 Flash Image fallback ──────────────────────────────────────────

def _generate_gemini31(client, prompt: str, output_path: Path) -> bool:
    """Generate one image with Gemini 3.1 Flash Image. Returns True on success."""
    from google.genai import types
    from PIL import Image as PILImage

    is_carousel = "carousel" in str(output_path)

    try:
        response = client.models.generate_content(
            model=GEMINI31_IMAGE_MODEL,
            contents=[prompt],
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
                temperature=0.8,
            ),
        )
        for part in response.candidates[0].content.parts:
            if part.inline_data is not None:
                raw = part.inline_data.data
                pil_img = PILImage.open(io.BytesIO(raw))
                if pil_img.mode != "RGB":
                    pil_img = pil_img.convert("RGB")
                if is_carousel:
                    # Square-crop center, resize to 500x500 (retina 2x for 250px display)
                    w, h = pil_img.size
                    side = min(w, h)
                    left = (w - side) // 2
                    top  = (h - side) // 2
                    pil_img = pil_img.crop((left, top, left + side, top + side))
                    pil_img = pil_img.resize((500, 500), PILImage.LANCZOS)
                output_path.parent.mkdir(parents=True, exist_ok=True)
                pil_img.save(str(output_path), "WEBP", quality=80, method=6)
                return True
        return False
    except Exception as e:
        print(f"    Gemini 3.1 flash image error: {e}")
        return False


def _generate_with_fallback(
    client, prompt: str, output_path: Path, retries: int = 2,
    gemini_primary: bool = False,
) -> bool:
    """Try Imagen 4, fall back to Gemini 3.1 Flash Image, with retries.
    If gemini_primary=True, tries Gemini 3.1 first (used for carousel images)."""
    for attempt in range(retries + 1):
        if gemini_primary:
            if _generate_gemini31(client, prompt, output_path):
                return True
            print(f"    ↩ Falling back to Imagen 4 (attempt {attempt+1})")
            if _generate_imagen4(client, prompt, output_path):
                return True
        else:
            if _generate_imagen4(client, prompt, output_path):
                return True
            print(f"    ↩ Falling back to Gemini 3.1 flash image (attempt {attempt+1})")
            if _generate_gemini31(client, prompt, output_path):
                return True
        if attempt < retries:
            time.sleep(3 * (attempt + 1))
    return False


# ── Main node ─────────────────────────────────────────────────────────────────

def image_generator(state: GraphState) -> GraphState:
    """
    Generate per-service and hero images using Imagen 4
    (Gemini 3.1 Flash Image as fallback).
    Images cached in input/generated-images/{site_slug}/.
    """
    merged = state["merged_config"]
    site_slug = merged["site_slug"]
    business = merged["business"]
    city = business["address"]["city"]
    state_abbr = business["address"]["state"]
    services = merged.get("services", [])

    log: list[str] = list(state.get("content_generation_log", []))

    cache_dir = Path("input") / "generated-images" / site_slug
    cache_dir.mkdir(parents=True, exist_ok=True)

    # Build prompt libraries
    service_prompts = _build_prompts(city, state_abbr)
    hero_prompts = _build_hero_prompts(city, state_abbr)

    # Assemble the full job list: [(filename, prompt, label), ...]
    jobs: list[tuple[str, str, str]] = []

    # 1. Hero images for core page types
    for hero_key, prompt in hero_prompts.items():
        jobs.append((f"{hero_key}.webp", prompt, hero_key))

    # 2. Per-service images
    for svc in services:
        slug = svc.get("slug", "")
        name = svc.get("name", slug)
        prompt = service_prompts.get(slug) or service_prompts["_default"].replace(
            "performing EV charger installation work",
            f"performing {name}",
        )
        jobs.append((f"svc-{slug}.webp", prompt, name))

    total = len(jobs)
    cached = sum(1 for fname, _, _ in jobs if (cache_dir / fname).exists())

    if cached >= total:
        log.append(f"🖼️  All {total} images cached for {site_slug}, skipping generation")
        _update_state_images(merged, site_slug, jobs, cache_dir)
        return {**state, "merged_config": merged, "content_generation_log": log}

    log.append(
        f"🖼️  Generating {total - cached} images "
        f"({cached} already cached) for {site_slug} — Imagen 4 + Gemini 3.1 fallback"
    )

    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        log.append("  ⚠️  GEMINI_API_KEY not set — skipping image generation")
        return {**state, "content_generation_log": log}

    from google import genai
    client = genai.Client(api_key=api_key)

    manifest: list[dict] = []
    generated = 0
    failed_streak = 0

    for fname, prompt, label in jobs:
        output_path = cache_dir / fname

        if output_path.exists():
            manifest.append({"filename": fname, "label": label, "cached": True})
            continue

        log.append(f"  🎨 [{generated + 1}/{total - cached}] {label}")
        success = _generate_with_fallback(
            client, prompt, output_path,
            gemini_primary=fname.startswith("carousel/")
        )

        if success:
            generated += 1
            failed_streak = 0
            manifest.append({"filename": fname, "label": label, "cached": False})
            time.sleep(1.5)
        else:
            failed_streak += 1
            log.append(f"  ❌ Failed: {label} (streak: {failed_streak})")
            manifest.append({"filename": fname, "label": label, "failed": True})
            if failed_streak >= 3:
                msg = (
                    f"🛑 STOPPING: Imagen 4 + Gemini 3.1 both failed {failed_streak} "
                    f"times consecutively. Generated {generated}/{total - cached}."
                )
                log.append(msg)
                raise RuntimeError(msg)

    manifest_path = cache_dir / "manifest.json"
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)

    total_available = generated + cached
    log.append(
        f"  ✅ {generated} new + {cached} cached = {total_available}/{total} images ready"
    )

    _update_state_images(merged, site_slug, jobs, cache_dir)
    return {**state, "merged_config": merged, "content_generation_log": log}


def _update_state_images(
    merged: dict, site_slug: str, jobs: list, cache_dir: Path
) -> None:
    """Update merged_config.images to point at the generated image directory."""
    available = [
        (f"/ev-images/{fname}", label)
        for fname, _, label in jobs
        if (cache_dir / fname).exists()
    ]
    merged["images"]["before_after_dir"] = f"generated/{site_slug}"
    merged["images"]["image_count"] = len(available)
    merged["images"]["naming_pattern"] = "gen-{nn}.webp"
    merged["images"]["generated_manifest"] = [
        {"src": src, "alt": label} for src, label in available
    ]
