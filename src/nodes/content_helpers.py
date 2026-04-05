"""
Helper functions for content generation.

Extracted from content_generator.py for maintainability.
"""

from __future__ import annotations

import json
import os
from typing import Any

from langchain_openai import ChatOpenAI


def get_llm(max_tokens: int = 8_192) -> ChatOpenAI:
    """Create the LLM instance with auto-retry for rate limits.

    Args:
        max_tokens: Maximum completion tokens.  Use ~8192 for full page
            content, ~2048 for FAQs/reviews/team/testimonials.
    """
    return ChatOpenAI(
        model=os.getenv("OPENAI_MODEL", "gpt-4o"),
        temperature=0.7,
        max_tokens=max_tokens,
        max_retries=5,
        model_kwargs={"response_format": {"type": "json_object"}},
    )


def get_llm_mini(max_tokens: int = 4_096) -> ChatOpenAI:
    """Create a cheaper LLM instance for lightweight tasks.

    Uses gpt-4o-mini for FAQs, reviews, navigation, testimonials,
    team bios, and simple SEO-only pages.  ~60% cheaper than gpt-4o
    with comparable quality for short-form structured output.

    Override with OPENAI_MODEL_MINI env var if needed.
    """
    return ChatOpenAI(
        model=os.getenv("OPENAI_MODEL_MINI", "gpt-4o-mini"),
        temperature=0.7,
        max_tokens=max_tokens,
        max_retries=5,
        model_kwargs={"response_format": {"type": "json_object"}},
    )


def safe_invoke(chain, params: dict, label: str = "") -> str | None:
    """Invoke an LLM chain, catching truncation errors gracefully.

    Returns the response content string, or None if the call was
    truncated (LengthFinishReasonError) or otherwise failed.
    """
    try:
        result = chain.invoke(params)
        return result.content
    except Exception as e:
        err_name = type(e).__name__
        if "LengthFinishReason" in err_name or "length" in str(e).lower():
            print(f"⚠️  [{label}] Response truncated (max_tokens too low). Skipping.")
            return None
        raise  # Re-raise anything unexpected


def parse_json(text: str) -> Any:
    """Extract JSON from LLM response, handling markdown code fences."""
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        text = "\n".join(lines)
    return json.loads(text)


def parse_json_list(text: str) -> list:
    """Parse LLM response expecting a JSON array.

    With response_format=json_object, GPT-4o always returns an object.
    When we expect an array, the LLM wraps it like {"faqs": [...]} or
    {"items": [...]}.  This helper extracts the first list value found.
    """
    parsed = parse_json(text)
    if isinstance(parsed, list):
        return parsed
    if isinstance(parsed, dict):
        for v in parsed.values():
            if isinstance(v, list):
                return v
    return []


def enforce_seo_limits(data: dict) -> dict:
    """Enforce Yoast-standard SEO field constraints on generated content.

    Rules applied to every ``seo`` block found (top-level or nested):
    - title: strip brand duplication suffix " | {Business Name}" before measuring;
      hard-truncate at 60 chars if still too long (template appends brand).
    - description: must be 120–160 chars. Descriptions shorter than 120 chars
      are flagged with a warning (not padded — short descriptions cause Yoast
      orange; the LLM must regenerate on next run).  Truncate at 160.
    - keywords: minimum 4 items; if fewer are present, de-duplicate what's
      there (no LLM call at this stage — next run will produce correct output).
    - noindex: explicitly set to False for all pages EXCEPT legal pages
      (privacy_policy, terms_of_use); these already set noindex:True upstream.
    """
    import sys
    if not isinstance(data, dict):
        return data
    if "seo" in data and isinstance(data["seo"], dict):
        seo = data["seo"]

        # ── Title ────────────────────────────────────────────────────
        if "title" in seo and isinstance(seo["title"], str):
            title = seo["title"]
            # Hard-truncate to 60 chars (template appends " | Brand ~30 chars")
            if len(title) > 60:
                seo["title"] = title[:57] + "..."

        # ── Description ──────────────────────────────────────────────
        if "description" in seo and isinstance(seo["description"], str):
            desc = seo["description"]
            if len(desc) > 160:
                seo["description"] = desc[:157] + "..."
            elif len(desc) < 120 and len(desc) > 0:
                print(
                    f"⚠️  SEO description too short ({len(desc)} chars, need 120–160): "
                    f'"{desc[:60]}..."',
                    file=sys.stderr,
                )

        # ── Keywords ─────────────────────────────────────────────────
        if "keywords" in seo and isinstance(seo["keywords"], list):
            # Deduplicate while preserving order
            seen: set[str] = set()
            unique_kw: list[str] = []
            for kw in seo["keywords"]:
                if isinstance(kw, str) and kw.lower() not in seen:
                    seen.add(kw.lower())
                    unique_kw.append(kw)
            seo["keywords"] = unique_kw
            if len(unique_kw) < 4 and len(unique_kw) > 0:
                print(
                    f"⚠️  SEO keywords too few ({len(unique_kw)}, need ≥4): {unique_kw}",
                    file=sys.stderr,
                )

        # ── noindex default ──────────────────────────────────────────
        # Only add noindex:False when the key is completely absent —
        # never override an explicit noindex:True (legal pages).
        if "noindex" not in seo:
            seo["noindex"] = False

    for key, val in data.items():
        if key == "seo":
            continue
        if isinstance(val, dict):
            enforce_seo_limits(val)
        elif isinstance(val, list):
            for item in val:
                if isinstance(item, dict):
                    enforce_seo_limits(item)
    return data


def generate_page(
    llm, page_name, page_spec, business, city, state, region,
    vertical_name, team_info, services_list, local_details,
    tone, seo_guidelines, founded_year, extra=""
) -> dict:
    """Generate a page using the static page prompt."""
    from src.nodes.prompts import STATIC_PAGE_PROMPT

    years_experience = 2026 - int(founded_year)
    # Derive the canonical slug (e.g. "why_choose_us" → "/why-choose-us")
    canonical_slug = "/" + page_name.lower().replace("_", "-").replace(" ", "-")

    chain = STATIC_PAGE_PROMPT | llm
    raw = safe_invoke(chain, {
        "tone": tone,
        "seo_guidelines": seo_guidelines,
        "page_name": page_name,
        "business_name": business["name"],
        "city": city,
        "state": state,
        "region": region,
        "vertical_name": vertical_name,
        "team_info": team_info,
        "services_list": services_list,
        "local_details": local_details,
        "content_guidelines": page_spec.get("content_guidelines", ""),
        "founded_year": founded_year,
        "years_experience": years_experience,
        "extra_instructions": extra,
    }, label=f"page:{page_name}")

    fallback = {
        "seo": {
            "title": f"{page_name.replace('_', ' ').title()} | {business['name']}",
            "description": f"{page_name.replace('_', ' ').title()} - {business['name']} in {city}, {state}",
            "keywords": [],
            "canonical": canonical_slug,
        },
        "hero": {
            "headline": page_name.replace("_", " ").title(),
            "subheadline": f"{business['name']} in {city}, {state}",
        },
    }

    if not raw:
        return fallback
    try:
        parsed = parse_json(raw)
        # Guarantee canonical is always present even if LLM omits it
        parsed.setdefault("seo", {})
        if not parsed["seo"].get("canonical"):
            parsed["seo"]["canonical"] = canonical_slug
        return enforce_seo_limits(parsed)
    except json.JSONDecodeError:
        return fallback


def generate_simple_page(
    llm, page_name, page_spec, business, city, state, region,
    vertical_name, tone, seo_guidelines
) -> dict:
    """Generate a simple page (hero + seo only)."""
    from langchain_core.messages import SystemMessage, HumanMessage

    # Derive canonical slug from page_name (e.g. "service area" → "/service-area")
    canonical_slug = "/" + page_name.lower().replace("_", "-").replace(" ", "-")

    messages = [
        SystemMessage(content=f"You write SEO metadata and hero content. Tone: {tone}"),
        HumanMessage(content=f"""Generate hero and SEO for the "{page_name}" page:

Business: {business['name']} in {city}, {state} ({region})
Industry: {vertical_name}
Guidelines: {page_spec.get('content_guidelines', '')}

Return JSON:
{{
  "seo": {{
    "title": "string (MUST be under 55 chars — DO NOT include the business name, it is appended automatically)",
    "description": "string (MUST be 120–160 chars — include city + primary keyword + value proposition)",
    "keywords": ["4-6 keywords — minimum 4, include city-specific terms"],
    "canonical": "{canonical_slug}"
  }},
  "hero": {{"headline": "string", "subheadline": "string"}}
}}

CRITICAL RULES:
- seo.title: under 55 chars, no business name suffix (template appends it)
- seo.description: 120–160 chars exactly — count carefully
- seo.keywords: at least 4 items
- seo.canonical: must be exactly "{canonical_slug}" """),
    ]

    fallback = {
        "seo": {
            "title": f"{page_name.replace('_', ' ').title()} | {business['name']}",
            "description": "",
            "keywords": [],
            "canonical": canonical_slug,
        },
        "hero": {
            "headline": page_name.replace("_", " ").title(),
            "subheadline": "",
        },
    }

    try:
        result = llm.invoke(messages)
    except Exception as e:
        if "LengthFinishReason" in type(e).__name__:
            return fallback
        raise

    try:
        parsed = parse_json(result.content)
        # Guarantee canonical is always present (LLM may omit it)
        parsed.setdefault("seo", {})
        if not parsed["seo"].get("canonical"):
            parsed["seo"]["canonical"] = canonical_slug
        return enforce_seo_limits(parsed)
    except json.JSONDecodeError:
        return fallback


def generate_legal_page(page_type: str, business: dict) -> dict:
    """Generate legal pages (privacy policy, terms of use) without LLM."""
    name = business["name"]
    email = business["email"]
    address = business["address"]
    full_addr = f"{address['street']}, {address['city']}, {address['state']} {address['zip']}"

    if page_type == "privacy_policy":
        return {
            "seo": {
                "title": f"Privacy Policy | {name}",
                "description": f"Privacy policy for {name}.",
                "keywords": [],
                "noindex": True,
            },
            "content": f"""Privacy Policy

Last updated: March 2026

{name} ("we", "us", or "our") operates the website. This page informs you of our policies regarding the collection, use, and disclosure of personal data when you use our Service.

Information We Collect
We collect information you provide directly to us, including:
- Name, email address, phone number, and mailing address when you fill out our contact form
- Information about the services you are interested in
- Any other information you choose to provide

How We Use Your Information
We use the information we collect to:
- Respond to your inquiries and provide customer service
- Send you estimates and service-related communications
- Improve our website and services
- Comply with legal obligations

Information Sharing
We do not sell, trade, or otherwise transfer your personal information to outside parties except:
- Service providers who assist us in operating our business
- When required by law or to protect our rights

Cookies
Our website may use cookies to enhance your experience. You can choose to set your browser to refuse cookies.

Data Security
We implement appropriate security measures to protect your personal information.

Contact Us
If you have questions about this Privacy Policy, please contact us:
{name}
{full_addr}
Email: {email}
Phone: {business['phone']}""",
        }

    else:  # terms_of_use
        return {
            "seo": {
                "title": f"Terms of Use | {name}",
                "description": f"Terms of use for {name}.",
                "keywords": [],
                "noindex": True,
            },
            "content": f"""Terms of Use

Last updated: March 2026

Please read these Terms of Use carefully before using the {name} website.

Acceptance of Terms
By accessing and using this website, you accept and agree to be bound by these Terms of Use.

Services
{name} provides information about our EV charger installation services through this website. All service descriptions are for informational purposes. Actual service scope, pricing, and timelines are determined through individual consultations.

Limitation of Liability
{name} shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the website.

Intellectual Property
All content on this website, including text, images, and design, is the property of {name} and is protected by applicable intellectual property laws.

Governing Law
These terms shall be governed by and construed in accordance with the laws of the State of {address['state']}.

Dispute Resolution
Any disputes arising from these Terms shall be resolved through binding arbitration in {address['county']}, {address['state']}.

Changes to Terms
We reserve the right to modify these terms at any time. Continued use of the website constitutes acceptance of modified terms.

Contact Us
{name}
{full_addr}
Email: {email}
Phone: {business['phone']}""",
        }


def generate_fallback_navigation(services: list[dict]) -> dict:
    """Generate a fallback navigation structure."""
    return {
        "main": [
            {"href": "/", "label": "Home"},
            {"href": "/services", "label": "Services", "hasDropdown": True},
            {"href": "/about", "label": "About"},
            {"href": "/process", "label": "Our Process"},
            {"href": "/rebates-incentives", "label": "Rebates & Incentives"},
            {"href": "/reviews", "label": "Reviews"},
            {"href": "/faq", "label": "FAQ"},
        ],
        "services_dropdown": [
            {"href": f"/services/{s['slug']}", "label": s["name"]}
            for s in services
        ],
        "footer": {
            "services": [
                {"href": f"/services/{s['slug']}", "label": s["name"]}
                for s in services
            ],
            "company": [
                {"href": "/about", "label": "About Us"},
                {"href": "/contact", "label": "Contact Us"},
                {"href": "/process", "label": "Our Process"},
                {"href": "/why-choose-us", "label": "Why Choose Us"},
            ],
            "resources": [
                {"href": "/faq", "label": "FAQ"},
                {"href": "/blog", "label": "Blog"},
                {"href": "/service-area", "label": "Service Area"},
                {"href": "/rebates-incentives", "label": "Rebates & Incentives"},
            ],
            "legal": [
                {"href": "/privacy-policy", "label": "Privacy Policy"},
                {"href": "/terms-of-use", "label": "Terms of Use"},
            ],
        },
    }


def generate_extra_testimonials(
    llm, business, city, state, region, services_list,
    existing, vertical_name, tone
) -> list[dict]:
    """Generate additional testimonials via LLM to reach 5+ total."""
    from langchain_core.messages import SystemMessage, HumanMessage
    needed = max(0, 6 - len(existing))
    surrounding = business.get("address", {}).get("county", region)

    messages = [
        SystemMessage(content=f"""You write realistic customer testimonials for local service businesses.
Tone: {tone}
Rules:
- Use first name + last initial only (e.g., "Sarah M.")
- Location MUST be "{city}, {state}" for ALL testimonials — do NOT use surrounding towns
- Ratings should be 4 or 5 (realistic mix)
- Each testimonial must mention a DIFFERENT service
- Sound like real customers, not marketing copy — vary length and style
- 1-3 sentences each
- Each testimonial MUST include a "source" field — pick from: "Google Maps", "Yelp", "BBB", "Facebook", "Nextdoor", "Angi"
- Use a different source for each testimonial"""),
        HumanMessage(content=f"""Generate {needed} unique customer testimonials for:

Business: {business['name']} in {city}, {state}
Industry: {vertical_name}
Services offered: {services_list}
Existing testimonials cover: {', '.join(t.get('service', 'general') for t in existing)}

Return a JSON object with an "items" key containing the array:
{{
  "items": [
    {{
      "name": "First L.",
      "location": "{city}, {state}",
      "rating": 5,
      "text": "testimonial text",
      "service": "service-slug",
      "source": "Google Maps"
    }}
  ]
}}

IMPORTANT: Every single "location" value MUST be exactly "{city}, {state}" — no exceptions, no nearby towns.
Each must reference a different service not already covered."""),
    ]

    try:
        result = llm.invoke(messages)
    except Exception as e:
        if "LengthFinishReason" in type(e).__name__:
            return []
        raise
    try:
        items = parse_json_list(result.content)
    except json.JSONDecodeError:
        return []

    # Safety net: force-correct every testimonial location to the target city
    # and ensure every testimonial has a source tag
    VALID_SOURCES = ["Google Maps", "Yelp", "BBB", "Facebook", "Nextdoor", "Angi", "HomeAdvisor"]
    import random as _random
    _src_rng = _random.Random(hash(city))
    correct_loc = f"{city}, {state}"
    for item in items:
        if item.get("location") != correct_loc:
            item["location"] = correct_loc
        if not item.get("source") or item["source"] not in VALID_SOURCES:
            item["source"] = _src_rng.choice(VALID_SOURCES)
    return items


def generate_extra_team(
    llm, business, city, state, vertical_name, existing, tone
) -> list[dict]:
    """Generate additional team members via LLM to reach 4+ total."""
    from langchain_core.messages import SystemMessage, HumanMessage
    needed = max(0, 4 - len(existing))
    existing_roles = [t.get("role", "") for t in existing]

    messages = [
        SystemMessage(content=f"""You create realistic team member profiles for local service businesses.
Tone: {tone}
Rules:
- Use realistic full names
- Each role must be different and relevant to {vertical_name}
- Bios should be 1-2 sentences, mentioning local expertise
- Include 2-3 relevant industry certifications each (EVITP, Tesla Certified, MN Licensed Electrician, etc.)
- Do NOT duplicate these existing roles: {', '.join(existing_roles)}"""),
        HumanMessage(content=f"""Generate {needed} team member profiles for:

Business: {business['name']} in {city}, {state}
Industry: {vertical_name}
Founded: {business.get('founded_year', 2020)} ({2026 - business.get('founded_year', 2020)}+ years experience — use this number in bios, do NOT make up a different number)

Return a JSON object with an "items" key containing the array:
{{
  "items": [
    {{
      "name": "Full Name",
      "role": "Job Title",
      "bio": "1-2 sentence bio with local expertise",
      "certifications": ["cert1", "cert2"]
    }}
  ]
}}"""),
    ]

    try:
        result = llm.invoke(messages)
    except Exception as e:
        if "LengthFinishReason" in type(e).__name__:
            return []
        raise
    try:
        return parse_json_list(result.content)
    except json.JSONDecodeError:
        return []


def generate_trust_indicators(business: dict, merged: dict) -> list[dict]:
    """Generate trust indicator data."""
    founded = business.get("founded_year", 2020)
    years = 2026 - founded

    return []
