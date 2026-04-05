"""
Domain Manager — Purchase & configure custom domains via Vercel Registrar.

Handles:
  - Domain purchase via Vercel Registrar API
  - Domain attachment to Vercel projects (apex + www redirect)
  - E.164 phone number formatting for WHOIS contact info
"""

from __future__ import annotations

import re
import time

import requests


def format_phone_e164(phone: str) -> str:
    """Convert phone like '(551) 366-5300' to E.164 format '+1.5513665300'."""
    digits = re.sub(r'\D', '', phone)
    # If already has country code (11 digits starting with 1)
    if len(digits) == 11 and digits.startswith('1'):
        return f"+1.{digits[1:]}"
    # 10 digit US number
    if len(digits) == 10:
        return f"+1.{digits}"
    # Already formatted correctly
    if phone.startswith('+1.'):
        return phone
    # Fallback: return with +1. prefix
    return f"+1.{digits}"


def purchase_domain(
    domain: str,
    site_config: dict,
    headers: dict,
    log: list[str],
) -> bool:
    """
    Purchase a domain via Vercel Registrar API.

    Uses business contact info from site_config for WHOIS registration.
    Returns True on success (or if domain is already owned), False on failure.
    """
    try:
        # Check if domain is already owned
        check_resp = requests.get(
            f"https://api.vercel.com/v5/domains/{domain}",
            headers=headers,
        )
        if check_resp.status_code == 200:
            data = check_resp.json()
            if data.get("domain", {}).get("verified") or data.get("verified"):
                log.append(f"🌐 Domain already owned: {domain}")
                return True

        # Check availability
        avail_resp = requests.get(
            f"https://api.vercel.com/v4/domains/status",
            headers=headers,
            params={"name": domain},
        )
        if avail_resp.status_code == 200:
            avail_data = avail_resp.json()
            if not avail_data.get("available", False):
                # Already registered (possibly by us, or taken)
                log.append(f"🌐 Domain {domain} not available (may already be owned)")
                return True  # Assume we own it

        # Build contact info from site config
        business = site_config.get("business", {})
        deployment = site_config.get("deployment", {})
        address = business.get("address", {})

        raw_phone = business.get("phone", "(201) 555-0100")
        e164_phone = format_phone_e164(raw_phone)

        contact = {
            "addressLine1": address.get("street", "123 Main Street"),
            "city": address.get("city", "Bergen County"),
            "country": "US",
            "email": deployment.get("registrant_email", "admin@example.com"),
            "firstName": business.get("owner_first", "Admin"),
            "lastName": business.get("owner_last", "User"),
            "organization": business.get("name", domain.replace(".com", "")),
            "phone": e164_phone,
            "postalCode": address.get("zip", "07000"),
            "state": address.get("state", "NJ"),
        }

        purchase_payload = {
            "name": domain,
            "expectedPrice": 0,
            "renew": True,
            "country": "US",
            "orgName": contact["organization"],
            "firstName": contact["firstName"],
            "lastName": contact["lastName"],
            "address1": contact["addressLine1"],
            "city": contact["city"],
            "state": contact["state"],
            "postalCode": contact["postalCode"],
            "phone": contact["phone"],
            "email": contact["email"],
        }

        purchase_resp = requests.post(
            "https://api.vercel.com/v5/domains",
            headers=headers,
            json=purchase_payload,
        )

        if purchase_resp.status_code in (200, 201):
            log.append(f"🌐 Domain purchased: {domain}")
            # Wait for DNS zone to be created
            log.append(f"⏳ Waiting for DNS zone to propagate...")
            time.sleep(15)
            return True
        elif purchase_resp.status_code == 409:
            log.append(f"🌐 Domain {domain} already registered")
            return True
        else:
            error = purchase_resp.text[:400]
            log.append(f"🌐 Domain purchase failed ({purchase_resp.status_code}): {error}")
            return False

    except Exception as e:
        log.append(f"Domain purchase error: {e}")
        return False


def configure_domain(
    project_name: str,
    domain: str,
    headers: dict,
    log: list[str],
) -> None:
    """Add a custom domain to the Vercel project."""
    # Add apex domain
    resp = requests.post(
        f"https://api.vercel.com/v10/projects/{project_name}/domains",
        headers=headers,
        json={"name": domain},
    )

    if resp.status_code in (200, 201):
        log.append(f"Custom domain configured: {domain}")
    elif resp.status_code == 409:
        log.append(f"Domain already configured: {domain}")
    else:
        log.append(f"Domain config failed: {resp.text[:300]}")

    # Add www → apex redirect
    www_domain = f"www.{domain}"
    www_resp = requests.post(
        f"https://api.vercel.com/v10/projects/{project_name}/domains",
        headers=headers,
        json={
            "name": www_domain,
            "redirect": domain,
            "redirectStatusCode": 301,
        },
    )

    if www_resp.status_code in (200, 201):
        log.append(f"WWW redirect configured: {www_domain} → {domain}")
    elif www_resp.status_code == 409:
        log.append(f"WWW redirect already configured: {www_domain}")
    else:
        log.append(f"WWW redirect failed: {www_resp.text[:200]}")
