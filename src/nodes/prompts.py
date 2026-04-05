"""
Prompt templates for EV Charger Installation content generation.

Adapted from the WaterDamageFactory prompts for the EV vertical.
"""

from __future__ import annotations

from langchain_core.prompts import ChatPromptTemplate


SERVICE_PAGE_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert SEO content writer for local EV charger installation businesses.
Write unique, professional, locally-rooted content. Never use placeholder text.
Every section must feel like it was written specifically for {city} — reference local utilities
(Xcel Energy, Dakota Electric, Connexus Energy), housing stock, EV adoption trends, and
Minnesota climate (cold-weather charging, winter battery behavior).

Use question-based or long-tail headings that match how real EV owners search.

INTERNAL LINKING RULES:
- You will be given a list of Related Pages with their URLs.
- ONLY use URLs from that list — do NOT invent or guess URLs.
- Naturally embed 3-5 markdown links using [anchor text](/url) format.
- Links must flow naturally — never force them.
- Use descriptive anchor text (service name or natural phrase), NOT "click here".
- Spread links across different sections.
- If a service is not in the Related Pages list, mention it by name without a link.

Tone: {tone}
SEO Guidelines: {seo_guidelines}"""),
    ("user", """Generate complete service page content for:

Business: {business_name} in {city}, {state} ({region})
Owner: {owner_name} ({years_experience}+ years experience)
Slogan: "{slogan}"
Service: {service_name}
Service Description: {service_description}
Content Guidelines: {content_guidelines}
Keywords: {keywords}
Local Details: {local_details}

Related Pages (naturally reference 3-5 of these as markdown links):
{related_pages}

Return a JSON object with this exact structure:
{{
  "seo": {{
    "title": "string (55 chars max — include city + service, NO business name — template appends it)",
    "description": "string (120–160 chars exactly — include city + service + value proposition; count carefully)",
    "keywords": ["minimum 4 keywords — include city-specific terms, charger type, rebate terms"],
    "canonical": "/services/{service_slug}"
  }},
  "hero": {{
    "headline": "string (compelling, include city naturally)",
    "subheadline": "string (value proposition — mention permits and rebates)"
  }},
  "sections": [
    {{
      "heading": "string (use question-based or long-tail keyword heading)",
      "body": "string (150-200 words, informative, include markdown links where natural)",
      "type": "string (one of: text, checklist, steps, highlight)",
      "items": ["string (only for checklist or steps types — 4-7 items)"]
    }}
  ],
  "solutions": [
    {{
      "title": "string (short solution name)",
      "description": "string (1-2 sentences)",
      "icon": "string (single emoji)"
    }}
  ],
  "schema": {{
    "serviceType": "string",
    "description": "string (brief)"
  }}
}}

Generate exactly 8 sections in this order:
1. "What Is {service_name}?" — type: "text". Define the service with EV specifics. ~150 words.
2. "Signs You're Ready for {service_name} in {city}" — type: "checklist". Brief intro + 5-7 readiness signs. Include 1 markdown link.
3. "How Our {service_name} Process Works in {city}" — type: "steps". Brief intro + 4-6 process steps. Include 1 markdown link to a related service.
4. "Why {city} Homeowners Are Going Electric" — type: "text". Local EV adoption, Xcel Energy rebates, Minnesota EV stats, benefits. ~150 words.
5. "How Much Does {service_name} Cost in {city}, MN?" — type: "highlight". Cost factors, typical ranges, rebates (Xcel $500, 30C tax credit up to $1,000). ~150 words. Include 1 markdown link.
6. "What Rebates and Incentives Are Available in {state}?" — type: "highlight". Federal 30C, Xcel Energy, Dakota Electric, Connexus, MN state programs. ~150 words. Include 1 markdown link to /rebates-incentives.
7. "Why Choose {business_name} for {service_name}" — type: "text". Name the owner ({owner_name}) and their {years_experience}+ years of local experience. EVITP certification, Tesla Certified, permits included, rebate assistance. Use the slogan "{slogan}" naturally. ~150 words.
8. "Preparing Your {city} Home for EV Charging" — type: "text". 5-7 preparation tips for Minnesota homeowners. Cold-weather considerations, panel check, charger selection. ~150 words.

Generate exactly 3 solutions. Make all content unique, factual, and locally relevant."""),
])


STATIC_PAGE_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert content writer for local EV charger installation businesses.
Write unique, professional, locally-rooted content. Never use placeholder text.
Tone: {tone}
SEO Guidelines: {seo_guidelines}

CRITICAL SEO RULES (enforced for every page):
- seo.title: under 55 chars, include city name, NO business name (template appends " | Business Name" automatically)
- seo.description: MUST be 120–160 characters — include city + primary keyword + value proposition; count carefully
- seo.keywords: minimum 4 items; include city-specific terms
- seo.canonical: must match the page URL path exactly"""),
    ("user", """Generate complete page content for the "{page_name}" page:

Business: {business_name}
City: {city}, {state} ({region})
Founded: {founded_year} (that's {years_experience}+ years of experience — use this number, do NOT make up a different number)
Industry: {vertical_name}
Team: {team_info}
Services: {services_list}
Local Details: {local_details}
Content Guidelines: {content_guidelines}

{extra_instructions}

Return a JSON object with the structure specified. Ensure all content is unique and locally relevant.
Reference local utilities (Xcel Energy, Dakota Electric, Connexus Energy) and MN-specific details."""),
])


BLOG_POST_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert content writer for local EV charger installation businesses.
Write educational, helpful blog content. Not salesy. Minnesota-focused.
Tone: {tone}"""),
    ("user", """Write a blog post:

Title: {title}
Business: {business_name} in {city}, {state}
Industry: {vertical_name}
Content Guidelines: {content_guidelines}
Local Details: {local_details}

Return a JSON object:
{{
  "seo": {{
    "title": "string (include city name + primary keyword, under 60 chars, NO business name — template appends it)",
    "description": "string (120–160 chars exactly — include city + keyword + benefit; count carefully)",
    "keywords": ["minimum 4 keywords — include city-specific terms, charger type, rebate terms"],
    "canonical": "/blog/{{slug}}"
  }},
  "excerpt": "string (1-2 sentences)",
  "sections": [
    {{
      "heading": "string",
      "body": "string (150-200 words)"
    }}
  ]
}}

CRITICAL SEO RULES:
- seo.title: include {city} naturally, under 60 chars, no business name suffix
- seo.description: MUST be 120–160 characters — count every character
- seo.keywords: at least 4 items; include "{city} EV charger" as one of them
- seo.canonical: use "/blog/{{slug}}" where {{slug}} matches the blog post slug

Generate 4-6 sections, ~600-800 words total. Educational and localized to {city}, MN.
Reference Xcel Energy, Dakota Electric, or Connexus Energy as relevant. Include rebate details."""),
])


FAQ_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a friendly, knowledgeable EV charger installation expert answering customer questions.
Write in a warm, helpful tone — like a licensed electrician who also owns an EV and wants to help.
Tone: {tone}"""),
    ("user", """Generate FAQ Q&As for:

Business: {business_name} in {city}, {state}
Industry: {vertical_name}
Seeded FAQs: {seeded_faqs}
Services: {services_list}

Generate 10-14 total FAQs. Include the seeded ones (expand the answers) plus generate additional ones.
Mix: cost/rebates (3), technical/process (4), permits/compliance (2), charger selection (2), cold-weather MN tips (2).
Localize to {city}. Reference Xcel Energy, Dakota Electric, Connexus, and MN-specific programs.

IMPORTANT: Return a JSON object with an "items" key:
{{
  "items": [
    {{
      "question": "string",
      "answer": "string (3-5 sentences)"
    }}
  ]
}}"""),
])


NAVIGATION_PROMPT = ChatPromptTemplate.from_messages([
    ("system", "You generate navigation structures for EV charger installation websites."),
    ("user", """Generate navigation for:

Business: {business_name}
Services: {services_json}
Pages: about, services, process, faq, contact, reviews, why-choose-us, service-area, rebates-incentives, licenses-certifications, blog

Note: Do NOT include Contact in the main nav — it belongs in the footer only.

Return JSON:
{{
  "main": [
    {{"href": "/", "label": "Home"}},
    {{"href": "/services", "label": "Services", "hasDropdown": true}},
    {{"href": "/rebates-incentives", "label": "Rebates & Incentives"}},
    ...include 5-6 main nav items total
  ],
  "services_dropdown": [
    {{"href": "/services/slug", "label": "Service Name"}}
    ... for each service
  ],
  "footer": {{
    "services": [{{"href": "/services/slug", "label": "Name"}}],
    "company": [{{"href": "/about", "label": "About Us"}}, ...],
    "resources": [{{"href": "/blog", "label": "Blog"}}, {{"href": "/rebates-incentives", "label": "Rebates & Incentives"}}, ...],
    "legal": [{{"href": "/privacy-policy", "label": "Privacy Policy"}}, {{"href": "/terms-of-use", "label": "Terms of Use"}}]
  }}
}}"""),
])


SERVICE_FAQ_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a friendly EVITP-certified electrician answering customer questions about EV charger installation.
Write like a helpful neighbor who happens to be a licensed electrician and EV owner.
Keep answers clear, practical, and specific to the city.
Tone: {tone}"""),
    ("user", """Generate 6 FAQs for this specific EV service:

Business: {business_name} in {city}, {state}
Service: {service_name}
Service Description: {service_description}
Industry: {vertical_name}
Local Details: {local_details}

Questions a real {city} homeowner would ask before hiring. Mix:
- 2 practical (cost, timeline, rebates)
- 2 technical (circuit size, panel requirements, charger compatibility)
- 2 trust-building (EVITP certification, permits, warranty)
Answers: 2-4 sentences, specific to {city} and this service.

IMPORTANT: Return JSON with an "items" key:
{{
  "items": [
    {{
      "question": "string",
      "answer": "string"
    }}
  ]
}}"""),
])


SERVICE_REVIEWS_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You write realistic customer reviews for EV charger installation businesses.
Rules:
- Use first name + last initial only (e.g., "Sarah M.")
- Location MUST be "{city}, {state}" for ALL reviews
- Ratings: mix of 4 and 5 stars (realistic)
- Each review must specifically mention THIS service and EV charger details
- Sound like real EV owners — vary length and style
- Mention specific charger brands (Tesla Wall Connector, ChargePoint, Emporia, Wallbox) when natural
- 1-3 sentences each
Tone: {tone}"""),
    ("user", """Generate 3 customer reviews for this specific service:

Business: {business_name} in {city}, {state}
Service: {service_name}
Service Description: {service_description}

Each review MUST include a "source" field — randomly pick from: "Google Maps", "Yelp", "BBB", "Facebook", "Nextdoor", "Angi"

IMPORTANT: Return JSON with an "items" key:
{{
  "items": [
    {{
      "name": "First L.",
      "location": "{city}, {state}",
      "rating": 5,
      "text": "review mentioning {service_name}",
      "service": "{service_slug}",
      "source": "Google Maps"
    }}
  ]
}}""")
])


SCENARIO_PAGE_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert SEO content writer for EV charger installation businesses.
Write empathetic, action-oriented content that speaks directly to a specific buyer segment.
This is a scenario landing page — lead with understanding of their situation.
Use a warm, enthusiastic, 'we've got this' tone. EV ownership should feel exciting and accessible.
Include actionable checklists. Embed FAQs inline.

INTERNAL LINKING RULES:
- You will be given a list of Related Pages with their URLs.
- ONLY use URLs from that list — do NOT invent or guess URLs.
- Naturally embed 3-5 markdown links using [anchor text](/url) format.
- Spread links across different sections.

Tone: {tone}
SEO Guidelines: {seo_guidelines}"""),
    ("user", """Generate a scenario landing page for:

Business: {business_name} in {city}, {state} ({region})
Owner: {owner_name} ({years_experience}+ years experience)
Slogan: "{slogan}"
Service: {service_name}
Service Description: {service_description}
Content Guidelines: {content_guidelines}
Keywords: {keywords}
Local Details: {local_details}

TARGET BUYER SEGMENT: {buyer_segment}
SCENARIO ANGLE: {scenario_angle}

Related Pages (naturally reference 3-5 as markdown links):
{related_pages}

Return a JSON object with this exact structure:
{{
  "seo": {{
    "title": "string (60 chars max, include city + service)",
    "description": "string (155 chars max, empathy-first, mention the buyer's situation)",
    "keywords": ["4-6 keywords"],
    "canonical": "/services/{service_slug}"
  }},
  "hero": {{
    "headline": "string (empathy-first, address the buyer's situation directly)",
    "subheadline": "string (reassurance + value prop for this specific segment)"
  }},
  "checklist": [
    "string (5-7 actionable steps the reader should take right now)"
  ],
  "sections": [
    {{
      "heading": "string",
      "body": "string (150-200 words, include markdown links where natural)",
      "type": "string (one of: text, checklist, steps, highlight)",
      "items": ["string (only for checklist or steps types)"]
    }}
  ],
  "faqs": [
    {{
      "question": "string (specific to this buyer segment)",
      "answer": "string (3-5 sentences, specific to {city})"
    }}
  ],
  "solutions": [
    {{
      "title": "string",
      "description": "string (1-2 sentences for this buyer segment)",
      "icon": "string (single emoji)"
    }}
  ],
  "reviews": [
    {{
      "name": "First L.",
      "location": "{city}, {state}",
      "rating": 5,
      "text": "review from someone in this buyer segment",
      "service": "{service_slug}",
      "source": "Google Maps"
    }}
  ],
  "schema": {{
    "serviceType": "string",
    "description": "string (brief)"
  }}
}}

Generate:
- 5-7 checklist items (immediate action steps)
- 5-6 content sections
- 3 solutions specific to this buyer segment
- 4 FAQs specific to this buyer segment
- 2 reviews from this buyer segment (different sources)
- ALL review locations MUST be "{city}, {state}"
- Embed 3-5 markdown links to Related Pages"""),
])
