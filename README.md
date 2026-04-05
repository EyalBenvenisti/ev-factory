# EV Factory v1

> LangGraph pipeline for generating and deploying EV Charger Installation service websites across the Minneapolis metro area.

Cloned from the WaterDamageFactory architecture — same pipeline, new vertical.

---

## 📋 Overview

EV Factory generates **10 production-ready Next.js websites** for EV charger installation services in the Minneapolis metro area. Each site is fully unique — different business owner, brand colors, testimonials, and locally-tailored content — but shares a common Next.js template.

### Target Cities

| City | Featured Service | Utility |
|------|-----------------|---------|
| Minneapolis | Home EV Charger Installation | Xcel Energy |
| Eden Prairie | Home EV Charger Installation | Xcel Energy |
| Bloomington | Commercial EV Charging Stations | Xcel Energy |
| Edina | Tesla Wall Connector Installation | Xcel Energy |
| Minnetonka | Home EV Charger Installation | Xcel Energy |
| Plymouth | Home EV Charger Installation | Xcel Energy |
| Richfield | Panel Upgrade for EV Charger | Xcel Energy |
| Burnsville | Home EV Charger Installation | Dakota Electric + Xcel |
| Maple Grove | Home EV Charger Installation | Xcel + Connexus |
| St. Louis Park | Multifamily EV Charging | Xcel Energy |

---

## 🏗️ Architecture

```
input/
  verticals/
    ev-charger-installation.json   ← Service definitions, pages spec, blog topics
  sites/
    minneapolis-ev-charger.json    ← Per-city config (owner, testimonials, SEO)
    eden-prairie-ev-charger.json
    ... (10 total)
  generated-images/                ← Gemini-generated install photos per site
  content-cache/                   ← LLM output cache (prevents costly regeneration)

src/
  main.py                          ← CLI entry point
  graph.py                         ← LangGraph StateGraph pipeline
  state.py                         ← GraphState TypedDict
  city_slogans.py                  ← EV-themed city slogans
  color_themes.py                  ← 10 brand color palettes
  nodes/
    config_loader.py               ← Load + merge site/vertical configs
    phone_provisioner.py           ← SignalWire MN phone numbers (612/952/763/651)
    image_generator.py             ← Gemini 2.5 Flash Image generation
    content_generator.py           ← LLM content orchestration
    content_helpers.py             ← LLM helpers, page generators
    service_content.py             ← Parallel service page generation
    page_content.py                ← Static pages, blog, nav, testimonials
    template_assembler.py          ← Copy template, write siteConfig.ts
    build_verifier.py              ← npm run build + SEO audit
    deployer.py                    ← GitHub push + Vercel prebuilt deploy
    milestone_handler.py           ← Human-in-the-loop review points
    domain_manager.py              ← Domain purchase via Vercel Registrar
    email_setup.py                 ← Forward Email DNS setup

templates/
  ev-charger-1/                    ← Next.js 15 template (symlink or copy)

output/
  minneapolis-ev-charger/          ← Generated site ready to deploy
  eden-prairie-ev-charger/
  ...

scripts/
  deploy_all_vercel.py             ← Deploy all 10 sites
  generate_blog_posts.py           ← Add extra blog posts to cached sites
```

### Pipeline Flow

```
START
  → config_loader          (load + merge configs)
  → phone_provisioner      (provision MN phone numbers via SignalWire)
  → image_generator        (generate EV install photos via Gemini)
  → content_generator      (LLM content: services, pages, blog, nav)
  → milestone_content_review  ← HUMAN CHECKPOINT 1
  → template_assembler     (copy template, write siteConfig.ts)
  → build_verifier         (npm run build, SEO audit)
  → milestone_build_review    ← HUMAN CHECKPOINT 2
  → deployer               (GitHub push + Vercel prebuilt deploy)
  → milestone_deploy_review   ← HUMAN CHECKPOINT 3
END
```

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Set up environment

```bash
cp .env.example .env
# Edit .env with your API keys
```

### 3. Link the template

```bash
# Option A: Symlink the existing EV site as the template
ln -s /Users/kaizen/Documents/GitHub/EVSites/mn-ev-charger-installation templates/ev-charger-1

# Option B: Copy it
cp -r /Users/kaizen/Documents/GitHub/EVSites/mn-ev-charger-installation templates/ev-charger-1
```

### 4. Run the pipeline

```bash
# Single site (development)
PYTHONPATH=. python src/main.py --site input/sites/minneapolis-ev-charger.json --skip-deploy --auto-approve

# Single site with full deploy
PYTHONPATH=. python src/main.py --site input/sites/eden-prairie-ev-charger.json

# All 10 sites, skip deploy, auto-approve
PYTHONPATH=. python src/main.py --all --skip-deploy --auto-approve

# All 10 sites, full deploy
PYTHONPATH=. python src/main.py --all --auto-approve

# Batch pattern
PYTHONPATH=. python src/main.py --batch "*-ev-charger" --skip-deploy --auto-approve
```

---

## 📂 Site Config Structure

Each site in `input/sites/` defines:

```json
{
  "site_slug": "minneapolis-ev-charger",
  "vertical": "ev-charger-installation",
  "variation_seed": 11,
  "business": {
    "name": "Metro EV Charging",
    "owner_name": "David Park",
    "phone": "(612) 555-0142",
    "email": "info@metroevcharging.com",
    "founded_year": 2021,
    "address": { "city": "Minneapolis", "state": "MN", ... }
  },
  "team": [...],
  "testimonials": [...],
  "faqs_seed": [...],
  "deployment": {
    "slug": "minneapolis-ev-charger",
    "vercel_project_name": "minneapolis-ev-charger",
    "custom_domain": "minneapolisevcharger.com",
    "github_repo": "EyalBenvenisti/minneapolis-ev-charger"
  }
}
```

---

## 🔑 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | ✅ | GPT-4o content generation |
| `OPENAI_MODEL` | optional | Default: `gpt-4o` |
| `OPENAI_MODEL_MINI` | optional | Default: `gpt-4o-mini` |
| `GEMINI_API_KEY` | ✅ | Image generation |
| `SIGNALWIRE_PROJECT_ID` | for phones | MN phone provisioning |
| `SIGNALWIRE_TOKEN` | for phones | SignalWire auth |
| `SIGNALWIRE_SPACE` | for phones | SignalWire space URL |
| `VERCEL_TOKEN` | for deploy | Vercel API token |
| `GITHUB_TOKEN` | for deploy | GitHub personal access token |
| `FORWARDEMAIL_API_KEY` | for email | Forward Email API key |
| `FORWARD_EMAIL_TO` | for email | Destination inbox for all forwarded mail |
| `LEAD_WEBHOOK_URL` | optional | Webhook for lead notifications |

---

## 🎨 EV-Specific Features

- **Rebates & Incentives page**: High-conversion page covering IRS Form 8911 (30% federal tax credit), Xcel Energy rebates, Dakota Electric programs, and Minnesota state incentives
- **EVITP + Tesla Certified**: Certification bar shows EV-specific credentials
- **MN phone area codes**: 612 (Minneapolis), 952 (south suburbs), 763 (northwest suburbs), 651 (east metro)
- **Utility-aware content**: Each city's site references the correct utility provider
- **Cold-weather FAQs**: EV charging tips specific to Minnesota winters

---

## 💡 Content Caching

Generated content is cached in `input/content-cache/{slug}.json`. To force regeneration:

```bash
rm input/content-cache/minneapolis-ev-charger.json
```

To add blog posts without full regeneration:
```bash
PYTHONPATH=. python scripts/generate_blog_posts.py --site minneapolis-ev-charger
```

---

## 📝 Notes

- All 10 site configs have pre-seeded phone numbers. If they contain "555", the phone provisioner will replace them with real SignalWire numbers.
- The template must exist at `templates/ev-charger-1` before running the pipeline.
- Build uses prebuilt Vercel deployment (0 build minutes consumed on Vercel's side).
