"""
Email Setup — Configure email forwarding via Forward Email + Vercel DNS.

Handles:
  - Forward Email domain registration & catch-all alias creation
  - MX, SPF, DKIM, Return-Path, DMARC DNS record creation via Vercel API
  - Forward Email DNS verification with retry loop
"""

from __future__ import annotations

import time

import requests


def setup_email_forwarding(
    domain: str,
    forward_to: str,
    vercel_headers: dict,
    fe_api_key: str,
    log: list[str],
) -> bool:
    """
    Set up email forwarding for a domain via Forward Email (forwardemail.net).

    Two-phase approach:
      Phase A — Forward Email API (requires FORWARDEMAIL_API_KEY):
        1. Register the domain on Forward Email platform
        2. Create/update a catch-all (*) alias → forward_to
        3. Retrieve SMTP DNS records (DKIM, Return-Path, DMARC) from API
      Phase B — Vercel DNS records:
        4. Add MX records (mx1/mx2.forwardemail.net)
        5. Add SPF TXT record
        6. Add site-verification TXT record (from API response)
        7. Add DKIM TXT record (domain-specific, from API)
        8. Add Return-Path CNAME record (fe-bounces → forwardemail.net)
        9. Add DMARC TXT record (domain-specific, from API)
      Phase C — Trigger Forward Email DNS verification

    Note: We do NOT add a plaintext forward-email= TXT record because the
    Enhanced Protection plan uses encrypted API-based aliases instead.

    Returns True on success, False on failure.
    """
    if not forward_to:
        log.append("⚠️  No forward email — skipping email forwarding")
        return False

    success = True
    verification_record = ""
    smtp_dns_records: dict = {}

    # ── Phase A: Forward Email API ─────────────────────────────────────
    if fe_api_key:
        verification_record, smtp_dns_records = _register_forward_email_domain(
            domain, forward_to, fe_api_key, log,
        )
    else:
        log.append("⚠️  FORWARDEMAIL_API_KEY not set — DNS-only setup (domain won't be registered)")

    try:
        # ── Phase B: Vercel DNS records ────────────────────────────────

        # Step 1: Add MX records via Vercel DNS
        mx_records = [
            (10, "mx1.forwardemail.net"),
            (20, "mx2.forwardemail.net"),
        ]
        for priority, mx_host in mx_records:
            mx_resp = requests.post(
                f"https://api.vercel.com/v4/domains/{domain}/records",
                headers=vercel_headers,
                json={
                    "name": "",
                    "type": "MX",
                    "value": mx_host,
                    "mxPriority": priority,
                },
            )
            if mx_resp.status_code in (200, 201):
                log.append(f"📧 DNS: MX {priority} {mx_host} added")
            elif mx_resp.status_code == 409:
                log.append(f"📧 DNS: MX {mx_host} already exists")
            else:
                log.append(f"📧 DNS MX failed: {mx_resp.text[:200]}")
                success = False

        # Step 2: Add SPF TXT record
        spf_resp = requests.post(
            f"https://api.vercel.com/v4/domains/{domain}/records",
            headers=vercel_headers,
            json={
                "name": "",
                "type": "TXT",
                "value": "v=spf1 a include:spf.forwardemail.net -all",
            },
        )
        if spf_resp.status_code in (200, 201):
            log.append(f"📧 DNS: SPF TXT record added for {domain}")
        elif spf_resp.status_code == 409:
            log.append(f"📧 DNS: SPF record already exists for {domain}")
        else:
            log.append(f"📧 DNS SPF failed: {spf_resp.text[:200]}")
            success = False

        # Step 3: Add site-verification TXT record (if we got one from the API)
        if verification_record:
            ver_resp = requests.post(
                f"https://api.vercel.com/v4/domains/{domain}/records",
                headers=vercel_headers,
                json={
                    "name": "",
                    "type": "TXT",
                    "value": f"forward-email-site-verification={verification_record}",
                },
            )
            if ver_resp.status_code in (200, 201):
                log.append(f"📧 DNS: site-verification TXT added ({verification_record})")
            elif ver_resp.status_code == 409:
                log.append(f"📧 DNS: site-verification TXT already exists for {domain}")
            else:
                log.append(f"📧 DNS site-verification TXT failed: {ver_resp.text[:200]}")

        # Step 4: Add DKIM TXT record (domain-specific RSA key from API)
        dkim = smtp_dns_records.get("dkim", {})
        if dkim.get("name") and dkim.get("value"):
            dkim_resp = requests.post(
                f"https://api.vercel.com/v4/domains/{domain}/records",
                headers=vercel_headers,
                json={
                    "name": dkim["name"],
                    "type": "TXT",
                    "value": dkim["value"],
                },
            )
            if dkim_resp.status_code in (200, 201):
                log.append(f"📧 DNS: DKIM TXT added ({dkim['name']})")
            elif dkim_resp.status_code == 409:
                log.append(f"📧 DNS: DKIM TXT already exists for {domain}")
            else:
                log.append(f"📧 DNS DKIM failed: {dkim_resp.text[:200]}")
                success = False
        elif fe_api_key:
            log.append("⚠️  No DKIM record returned from Forward Email API")

        # Step 5: Add Return-Path CNAME record (fe-bounces → forwardemail.net)
        rp = smtp_dns_records.get("return_path", {})
        if rp.get("name") and rp.get("value"):
            rp_resp = requests.post(
                f"https://api.vercel.com/v4/domains/{domain}/records",
                headers=vercel_headers,
                json={
                    "name": rp["name"],
                    "type": "CNAME",
                    "value": rp["value"],
                },
            )
            if rp_resp.status_code in (200, 201):
                log.append(f"📧 DNS: Return-Path CNAME added ({rp['name']} → {rp['value']})")
            elif rp_resp.status_code == 409:
                log.append(f"📧 DNS: Return-Path CNAME already exists for {domain}")
            else:
                log.append(f"📧 DNS Return-Path failed: {rp_resp.text[:200]}")
                success = False
        elif fe_api_key:
            log.append("⚠️  No Return-Path record returned from Forward Email API")

        # Step 6: Add DMARC TXT record (domain-specific rua address from API)
        # Use p=none instead of p=reject so forwarded emails are not rejected
        # by the destination server while DKIM propagates / for forwarding compatibility
        dmarc = smtp_dns_records.get("dmarc", {})
        if dmarc.get("name") and dmarc.get("value"):
            # Override p=reject → p=none for forwarding compatibility
            dmarc_value = dmarc["value"].replace("p=reject", "p=none")
            dmarc_resp = requests.post(
                f"https://api.vercel.com/v4/domains/{domain}/records",
                headers=vercel_headers,
                json={
                    "name": dmarc["name"],
                    "type": "TXT",
                    "value": dmarc_value,
                },
            )
            if dmarc_resp.status_code in (200, 201):
                log.append(f"📧 DNS: DMARC TXT added ({dmarc['name']})")
            elif dmarc_resp.status_code == 409:
                log.append(f"📧 DNS: DMARC TXT already exists for {domain}")
            else:
                log.append(f"📧 DNS DMARC failed: {dmarc_resp.text[:200]}")
                success = False
        elif fe_api_key:
            log.append("⚠️  No DMARC record returned from Forward Email API")

        # ── Phase C: Verify DNS with Forward Email (retry loop) ─────────
        if fe_api_key:
            _verify_email_dns(domain, fe_api_key, log)

        if success:
            log.append(f"✅ Email forwarding configured: *@{domain} → {forward_to} (via Forward Email)")
        else:
            log.append(f"⚠️  Email forwarding partially configured for {domain}")
        return success

    except Exception as e:
        log.append(f"📧 Email forwarding error: {e}")
        return False


def _verify_email_dns(
    domain: str,
    fe_api_key: str,
    log: list[str],
    max_attempts: int = 5,
    delay_secs: int = 10,
) -> None:
    """Trigger Forward Email DNS verification with retry loop."""
    fe_auth = (fe_api_key, "")

    for attempt in range(1, max_attempts + 1):
        try:
            # Trigger verification scan
            verify_resp = requests.get(
                f"https://api.forwardemail.net/v1/domains/{domain}/verify-records",
                auth=fe_auth,
                timeout=30,
            )
            if verify_resp.status_code == 200:
                body = verify_resp.text.strip()
                if "verified" in body.lower():
                    log.append(f"📧 Forward Email: DNS records verified (attempt {attempt})")
                else:
                    log.append(f"📧 Forward Email verify: {body[:200]}")
            else:
                log.append(f"📧 Forward Email verify returned {verify_resp.status_code}")

            # Check individual flags on the domain object
            status_resp = requests.get(
                f"https://api.forwardemail.net/v1/domains/{domain}",
                auth=fe_auth,
                timeout=30,
            )
            if status_resp.status_code == 200:
                d = status_resp.json()
                flags = {
                    "mx": d.get("has_mx_record", False),
                    "txt": d.get("has_txt_record", False),
                    "dkim": d.get("has_dkim_record", False),
                    "return_path": d.get("has_return_path_record", False),
                    "dmarc": d.get("has_dmarc_record", False),
                    "spf": d.get("has_spf_record", False),
                }
                # MX + TXT are required for forwarding; the rest are
                # outbound SMTP flags that Forward Email may not flip
                # until SMTP is explicitly enabled on the domain.
                core_ok = flags["mx"] and flags["txt"]
                all_ok = all(flags.values())

                if all_ok:
                    log.append("📧 Forward Email: all 6 DNS flags verified ✅")
                    break
                elif core_ok and attempt >= 3:
                    # MX+TXT confirmed; DKIM/SPF/DMARC/Return-Path
                    # flags are outbound-SMTP-only — stop retrying.
                    extras = [k for k, v in flags.items() if not v]
                    log.append(
                        f"📧 Forward Email: MX+TXT verified ✅ "
                        f"(outbound SMTP flags not yet active: {', '.join(extras)} "
                        f"— these activate when SMTP sending is enabled)"
                    )
                    break
                elif attempt < max_attempts:
                    pending = [k for k, v in flags.items() if not v]
                    log.append(
                        f"📧 Forward Email: attempt {attempt}/{max_attempts} — "
                        f"pending: {', '.join(pending)}. Retrying in {delay_secs}s…"
                    )
                    time.sleep(delay_secs)
                else:
                    pending = [k for k, v in flags.items() if not v]
                    log.append(
                        f"📧 Forward Email: DNS verification incomplete after "
                        f"{max_attempts} attempts — still pending: {', '.join(pending)}"
                    )
            else:
                log.append(f"📧 Forward Email status check failed: {status_resp.status_code}")
                break

        except Exception as e:
            log.append(f"📧 Forward Email verify error (attempt {attempt}): {e}")
            if attempt < max_attempts:
                time.sleep(delay_secs)


def _register_forward_email_domain(
    domain: str,
    forward_to: str,
    api_key: str,
    log: list[str],
) -> tuple[str, dict]:
    """
    Register a domain on Forward Email and set up the catch-all alias.

    Uses Forward Email API with HTTP Basic Auth (key as username, empty password).
    Returns (verification_record, smtp_dns_records) tuple.
    smtp_dns_records is a dict with 'dkim', 'return_path', 'dmarc' keys.
    """
    fe_base = "https://api.forwardemail.net/v1"
    auth = (api_key, "")
    smtp_dns_records: dict = {}

    try:
        # ── Step 1: Register the domain on Forward Email ──
        domain_resp = requests.post(
            f"{fe_base}/domains",
            auth=auth,
            json={"domain": domain},
        )

        if domain_resp.status_code in (200, 201):
            data = domain_resp.json()
            verification_record = data.get("verification_record", "")
            smtp_dns_records = data.get("smtp_dns_records", {})
            domain_id = data.get("id", "")
            log.append(f"📧 Forward Email: domain registered ({domain}, id: {domain_id})")
        elif domain_resp.status_code == 409:
            # Domain already exists — fetch it to get the verification_record + smtp records
            log.append(f"📧 Forward Email: domain already registered ({domain})")
            get_resp = requests.get(
                f"{fe_base}/domains/{domain}",
                auth=auth,
            )
            if get_resp.status_code == 200:
                data = get_resp.json()
                verification_record = data.get("verification_record", "")
                smtp_dns_records = data.get("smtp_dns_records", {})
            else:
                log.append(f"📧 Forward Email: could not fetch domain info: {get_resp.text[:200]}")
                return "", {}
        else:
            log.append(f"📧 Forward Email domain registration failed: {domain_resp.text[:300]}")
            return "", {}

        # ── Step 2: Create or update catch-all alias ──
        # First, list existing aliases
        aliases_resp = requests.get(
            f"{fe_base}/domains/{domain}/aliases",
            auth=auth,
        )

        catchall_id = ""
        if aliases_resp.status_code == 200:
            for alias in aliases_resp.json():
                if alias.get("name") == "*":
                    catchall_id = alias.get("id", "")
                    current_recipients = alias.get("recipients", [])
                    if forward_to in current_recipients:
                        log.append(f"📧 Forward Email: catch-all alias already configured → {forward_to}")
                        return verification_record, smtp_dns_records
                    break

        if catchall_id:
            # Update existing catch-all alias
            update_resp = requests.put(
                f"{fe_base}/domains/{domain}/aliases/{catchall_id}",
                auth=auth,
                json={"recipients": [forward_to]},
            )
            if update_resp.status_code == 200:
                log.append(f"📧 Forward Email: catch-all alias updated → {forward_to}")
            else:
                log.append(f"📧 Forward Email: alias update failed: {update_resp.text[:200]}")
        else:
            # Create catch-all alias
            create_alias_resp = requests.post(
                f"{fe_base}/domains/{domain}/aliases",
                auth=auth,
                json={"name": "*", "recipients": [forward_to]},
            )
            if create_alias_resp.status_code in (200, 201):
                log.append(f"📧 Forward Email: catch-all alias created → {forward_to}")
            elif create_alias_resp.status_code == 400:
                log.append("📧 Forward Email: catch-all alias already exists")
            else:
                log.append(f"📧 Forward Email: alias creation failed: {create_alias_resp.text[:200]}")

        return verification_record, smtp_dns_records

    except Exception as e:
        log.append(f"📧 Forward Email API error: {e}")
        return "", {}
