"""
Node 1b — Phone Provisioner

Runs immediately after config_loader and before content_generator.
Purchases a memorable local phone number via SignalWire so that the
real number is baked into every page during content generation.

Minnesota area codes: 612 (Minneapolis), 763 (northwest suburbs),
952 (south/southwest suburbs), 651 (east metro — fallback).

Requires SIGNALWIRE_PROJECT_ID, SIGNALWIRE_TOKEN, SIGNALWIRE_SPACE env vars.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

import requests

from src.state import GraphState

# Minnesota area codes ordered by priority
_MN_AREA_CODES = ["612", "952", "763", "651"]

_ALREADY_ASSIGNED: set[str] = set()


def phone_provisioner(state: GraphState) -> GraphState:
    """
    If the site's phone is a 555 placeholder, purchase a real number and
    inject it into merged_config so all downstream nodes use the real phone.
    """
    log: list[str] = list(state.get("content_generation_log", []))
    merged = state.get("merged_config", {})
    site_config = state.get("site_config", {})
    slug = merged.get("site_slug", "")

    business = merged.get("business", {})
    current_phone = business.get("phone", "")

    # Only provision if the phone is a placeholder
    if "555" not in current_phone:
        log.append(f"📞 Phone already set: {current_phone} — skipping provisioning")
        return {**state, "content_generation_log": log}

    sw_project = os.environ.get("SIGNALWIRE_PROJECT_ID", "")
    sw_token = os.environ.get("SIGNALWIRE_TOKEN", "")
    sw_space = os.environ.get("SIGNALWIRE_SPACE", "")

    if not (sw_project and sw_token and sw_space):
        log.append("⚠️  SIGNALWIRE credentials not set — keeping placeholder phone")
        return {**state, "content_generation_log": log}

    log.append(f"📞 Current phone is placeholder ({current_phone}) — provisioning real number…")
    purchased = _purchase_memorable_number(slug, sw_project, sw_token, sw_space, log)

    if not purchased:
        log.append("📞 ⚠️  Could not provision number — pipeline continues with placeholder")
        return {**state, "content_generation_log": log}

    purchased_number, purchased_sid = purchased
    formatted = _format_phone_us(purchased_number)
    log.append(f"📞 ✅ Provisioned {formatted} for {slug}")

    if _should_auto_configure_inbound_recording():
        voice_url = _build_inbound_voice_url(merged, site_config)
        if voice_url:
            configured = _configure_inbound_voice_handler(
                phone_sid=purchased_sid,
                voice_url=voice_url,
                project_id=sw_project,
                token=sw_token,
                space=sw_space,
                log=log,
            )
            if configured:
                log.append(f"📞 🎙️  Inbound recording enabled via {voice_url}")
            else:
                log.append("📞 ⚠️  Purchased number, but inbound recording setup failed")

    updated_business = {**business, "phone": formatted}
    updated_merged = {**merged, "business": updated_business}
    updated_site = dict(site_config)
    if "business" in updated_site:
        updated_site["business"] = {**updated_site["business"], "phone": formatted}

    _update_phone_in_site_json(slug, formatted, log)

    return {
        **state,
        "merged_config": updated_merged,
        "site_config": updated_site,
        "content_generation_log": log,
    }


def _load_assigned_phones() -> set[str]:
    assigned: set[str] = set()
    sites_dir = Path("input/sites")
    if not sites_dir.exists():
        return assigned
    for p in sites_dir.glob("*.json"):
        try:
            data = json.loads(p.read_text())
            phone = data.get("business", {}).get("phone", "")
            if phone and "555" not in phone:
                assigned.add("".join(c for c in phone if c.isdigit()))
        except Exception:
            pass
    return assigned


def _memorability_score(e164: str) -> int:
    digits = e164.lstrip("+")
    if len(digits) == 11 and digits.startswith("1"):
        digits = digits[1:]
    local = digits[3:]
    score = 0
    i = 0
    while i < len(local):
        run_len = 1
        while i + run_len < len(local) and local[i + run_len] == local[i]:
            run_len += 1
        if run_len >= 4:
            score += 15
        elif run_len == 3:
            score += 8
        elif run_len == 2:
            score += 3
        i += run_len
    for start in range(len(local) - 2):
        a, b, c = int(local[start]), int(local[start + 1]), int(local[start + 2])
        if b - a == 1 and c - b == 1:
            score += 5
        elif a - b == 1 and b - c == 1:
            score += 5
    if local.endswith("000"):
        score += 6
    elif local.endswith("00"):
        score += 4
    if len(set(local[-4:])) == 1:
        score += 20
    return score


def _format_phone_us(e164: str) -> str:
    digits = e164.lstrip("+")
    if len(digits) == 11 and digits.startswith("1"):
        digits = digits[1:]
    if len(digits) == 10:
        return f"({digits[:3]}) {digits[3:6]}-{digits[6:]}"
    return e164


def _is_truthy(value: str | None) -> bool:
    return str(value or "").strip().lower() in {"1", "true", "yes", "on"}


def _should_auto_configure_inbound_recording() -> bool:
    return _is_truthy(os.environ.get("SIGNALWIRE_AUTO_RECORD_INCOMING"))


def _build_inbound_voice_url(merged: dict[str, Any], site_config: dict[str, Any]) -> str:
    for candidate in (
        merged.get("seo", {}).get("site_url", ""),
        site_config.get("seo", {}).get("site_url", ""),
    ):
        if candidate:
            return candidate.rstrip("/") + "/api/voice"
    for candidate in (
        merged.get("deployment", {}).get("custom_domain", ""),
        site_config.get("deployment", {}).get("custom_domain", ""),
        merged.get("domain", ""),
    ):
        if candidate:
            cleaned = str(candidate).replace("https://", "").replace("http://", "").strip("/")
            if cleaned:
                return f"https://{cleaned}/api/voice"
    return ""


def _configure_inbound_voice_handler(
    phone_sid: str, voice_url: str, project_id: str, token: str, space: str, log: list[str]
) -> bool:
    if not phone_sid:
        return False
    base_url = f"https://{space}/api/laml/2010-04-01/Accounts/{project_id}"
    try:
        resp = requests.post(
            f"{base_url}/IncomingPhoneNumbers/{phone_sid}.json",
            auth=(project_id, token),
            data={"VoiceUrl": voice_url, "VoiceMethod": "POST"},
            timeout=15,
        )
        return resp.status_code in (200, 201)
    except Exception as exc:
        log.append(f"   ⚠️  Voice handler error: {exc}")
        return False


def _purchase_memorable_number(
    slug: str, project_id: str, token: str, space: str, log: list[str]
) -> tuple[str, str] | None:
    global _ALREADY_ASSIGNED
    if not _ALREADY_ASSIGNED:
        _ALREADY_ASSIGNED = _load_assigned_phones()

    base_url = f"https://{space}/api/laml/2010-04-01/Accounts/{project_id}"
    auth = (project_id, token)

    try:
        all_candidates: list[tuple[int, str]] = []

        for area_code in _MN_AREA_CODES:
            log.append(f"📞 Searching area code {area_code} (MN)…")
            resp = requests.get(
                f"{base_url}/AvailablePhoneNumbers/US/Local.json",
                auth=auth,
                params={"AreaCode": area_code, "VoiceEnabled": "true", "SmsEnabled": "true", "Limit": "30"},
                timeout=15,
            )
            if resp.status_code != 200:
                log.append(f"   Search failed ({resp.status_code})")
                continue
            available = resp.json().get("available_phone_numbers", [])
            if not available:
                log.append(f"   No numbers in {area_code}")
                continue
            log.append(f"   Found {len(available)} candidates in {area_code}")
            for entry in available:
                number = entry["phone_number"]
                digits_only = "".join(c for c in number if c.isdigit())
                if digits_only in _ALREADY_ASSIGNED:
                    continue
                score = _memorability_score(number)
                all_candidates.append((score, number))
            if area_code == "612" and all_candidates:
                best_so_far = max(c[0] for c in all_candidates)
                if best_so_far >= 8:
                    break

        if not all_candidates:
            log.append("📞 ❌ No available numbers across all area codes")
            return None

        all_candidates.sort(key=lambda c: c[0], reverse=True)
        best_score, best_number = all_candidates[0]
        log.append(f"📞 Selected: {_format_phone_us(best_number)} (score: {best_score})")

        friendly = slug.replace("-", " ").title()
        buy_resp = requests.post(
            f"{base_url}/IncomingPhoneNumbers.json",
            auth=auth,
            data={"PhoneNumber": best_number, "FriendlyName": friendly},
            timeout=15,
        )
        if buy_resp.status_code not in (200, 201):
            for _, fb_number in all_candidates[1:6]:
                retry = requests.post(
                    f"{base_url}/IncomingPhoneNumbers.json",
                    auth=auth,
                    data={"PhoneNumber": fb_number, "FriendlyName": friendly},
                    timeout=15,
                )
                if retry.status_code in (200, 201):
                    best_number = fb_number
                    buy_resp = retry
                    break
            else:
                log.append("📞 ❌ Could not purchase any candidate number")
                return None

        sid = buy_resp.json().get("sid", "")
        digits_only = "".join(c for c in best_number if c.isdigit())
        _ALREADY_ASSIGNED.add(digits_only)
        return best_number, sid

    except Exception as e:
        log.append(f"📞 SignalWire error: {e}")
        return None


def _update_phone_in_site_json(slug: str, new_phone: str, log: list[str]) -> None:
    try:
        site_json_path = Path("input/sites") / f"{slug}.json"
        if not site_json_path.exists():
            return
        with open(site_json_path) as f:
            data = json.load(f)
        data["business"]["phone"] = new_phone
        with open(site_json_path, "w") as f:
            json.dump(data, f, indent=2)
            f.write("\n")
        log.append(f"   ✅ Updated input JSON: {site_json_path}")
    except Exception as e:
        log.append(f"   ⚠️  Failed to update input JSON: {e}")
