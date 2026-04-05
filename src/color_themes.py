"""
Color Themes — 10 unique EV-brand palettes for Minneapolis-area sites.

EV brands lean into electric blues, greens, and bold accents.
Each site gets one theme based on its variation_seed.
"""

from __future__ import annotations

THEMES: list[dict] = [
    # 0 — Electric Blue (primary) + Emerald (accent CTA)
    {
        "name": "electric-blue",
        "primary": {
            "50": "#eff6ff", "100": "#dbeafe", "200": "#bfdbfe",
            "300": "#93c5fd", "400": "#60a5fa", "500": "#3b82f6",
            "600": "#2563eb", "700": "#1d4ed8", "800": "#1e40af",
            "900": "#1e3a8a", "950": "#172554",
        },
        "accent": {
            "50": "#ecfdf5", "100": "#d1fae5", "200": "#a7f3d0",
            "300": "#6ee7b7", "400": "#34d399", "500": "#10b981",
            "600": "#059669", "700": "#047857", "800": "#065f46",
            "900": "#064e3b", "950": "#022c22",
        },
    },
    # 1 — Emerald Green (primary) + Blue (accent CTA)
    {
        "name": "ev-green",
        "primary": {
            "50": "#f0fdf4", "100": "#dcfce7", "200": "#bbf7d0",
            "300": "#86efac", "400": "#4ade80", "500": "#22c55e",
            "600": "#16a34a", "700": "#15803d", "800": "#166534",
            "900": "#14532d", "950": "#052e16",
        },
        "accent": {
            "50": "#eff6ff", "100": "#dbeafe", "200": "#bfdbfe",
            "300": "#93c5fd", "400": "#60a5fa", "500": "#3b82f6",
            "600": "#2563eb", "700": "#1d4ed8", "800": "#1e40af",
            "900": "#1e3a8a", "950": "#172554",
        },
    },
    # 2 — Cyan / Hyperblue (primary) + Amber (accent CTA)
    {
        "name": "hyperblue",
        "primary": {
            "50": "#ecfeff", "100": "#cffafe", "200": "#a5f3fc",
            "300": "#67e8f9", "400": "#22d3ee", "500": "#06b6d4",
            "600": "#0891b2", "700": "#0e7490", "800": "#155e75",
            "900": "#164e63", "950": "#083344",
        },
        "accent": {
            "50": "#fefce8", "100": "#fef9c3", "200": "#fef08a",
            "300": "#fde047", "400": "#facc15", "500": "#eab308",
            "600": "#ca8a04", "700": "#a16207", "800": "#854d0e",
            "900": "#713f12", "950": "#422006",
        },
    },
    # 3 — Forest / Teal Green (primary) + Orange (accent CTA)
    {
        "name": "rivian-forest",
        "primary": {
            "50": "#f0fdfa", "100": "#ccfbf1", "200": "#99f6e4",
            "300": "#5eead4", "400": "#2dd4bf", "500": "#14b8a6",
            "600": "#0d9488", "700": "#0f766e", "800": "#115e59",
            "900": "#134e4a", "950": "#042f2e",
        },
        "accent": {
            "50": "#fff7ed", "100": "#ffedd5", "200": "#fed7aa",
            "300": "#fdba74", "400": "#fb923c", "500": "#f97316",
            "600": "#ea580c", "700": "#c2410c", "800": "#9a3412",
            "900": "#7c2d12", "950": "#431407",
        },
    },
    # 4 — Charge Orange (primary) + Blue (accent CTA)
    {
        "name": "charge-orange",
        "primary": {
            "50": "#fff7ed", "100": "#ffedd5", "200": "#fed7aa",
            "300": "#fdba74", "400": "#fb923c", "500": "#f97316",
            "600": "#ea580c", "700": "#c2410c", "800": "#9a3412",
            "900": "#7c2d12", "950": "#431407",
        },
        "accent": {
            "50": "#eff6ff", "100": "#dbeafe", "200": "#bfdbfe",
            "300": "#93c5fd", "400": "#60a5fa", "500": "#3b82f6",
            "600": "#2563eb", "700": "#1d4ed8", "800": "#1e40af",
            "900": "#1e3a8a", "950": "#172554",
        },
    },
]


def get_theme_for_site(site_slug: str, variation_seed: int = 0) -> dict:
    """Return a color theme for a site based on its variation_seed."""
    index = variation_seed % len(THEMES)
    return THEMES[index]


def generate_tailwind_config(theme: dict) -> str:
    """Generate a complete tailwind.config.ts file with the site's brand colors."""
    p = theme["primary"]
    a = theme["accent"]

    # CTA = accent-500 button, hover = accent-600, light = accent-400 for gradient top
    cta_color = a.get("500", "#22c55e")
    cta_hover = a.get("600", "#16a34a")
    cta_light = a.get("400", "#34d399")   # lighter shade for 3D gradient top
    cta_text = "#ffffff"                   # always white on solid CTA buttons

    # Hero gradient: primary-800 → primary-900 → primary-950
    hero_mid = p.get("800", "#1e40af")
    hero_dark = p.get("900", "#1e3a8a")
    hero_darkest = p.get("950", p.get("900", "#172554"))

    # CTA block: primary-950 → primary-900 → accent-900 diagonal
    cta_start = p.get("950", p.get("900", "#172554"))
    cta_mid = p.get("900", "#1e3a8a")
    cta_end = a.get("900", "#064e3b")

    # Section tint: primary-50 → accent-50 → white radial
    section_start = p.get("50", "#eff6ff")
    section_mid = a.get("50", "#f0fdf4")

    primary_lines = []
    for k, v in p.items():
        primary_lines.append(f'          "{k}": "{v}",')

    accent_lines = []
    for k, v in a.items():
        accent_lines.append(f'          "{k}": "{v}",')

    primary_block = "\n".join(primary_lines)
    accent_block = "\n".join(accent_lines)

    return f'''import type {{ Config }} from "tailwindcss";

const config: Config = {{
  content: [
    "./app/**/*.{{js,ts,jsx,tsx,mdx}}",
    "./components/**/*.{{js,ts,jsx,tsx,mdx}}",
    "./lib/**/*.{{js,ts,jsx,tsx,mdx}}",
  ],
  theme: {{
    extend: {{
      colors: {{
        cta: "{cta_color}",
        "cta-hover": "{cta_hover}",
        "cta-light": "{cta_light}",
        "cta-text": "{cta_text}",
        primary: {{
{primary_block}
        }},
        accent: {{
{accent_block}
        }},
      }},
      backgroundImage: {{
        "hero-gradient": "radial-gradient(ellipse 120% 80% at 60% 40%, {hero_mid} 0%, {hero_dark} 40%, {hero_darkest} 100%)",
        "section-tint": "radial-gradient(ellipse 140% 100% at 50% 0%, {section_start} 0%, {section_mid} 40%, #ffffff 100%)",
        "cta-gradient": "linear-gradient(135deg, {cta_start} 0%, {cta_mid} 50%, {cta_end} 100%)",
        "page-ambient": "radial-gradient(ellipse 80% 60% at 20% 10%, {section_start} 0%, {section_mid} 30%, #f7fee7 60%, #ffffff 100%)",
        "btn-primary-gradient": "linear-gradient(180deg, {cta_light} 0%, {cta_color} 45%, {cta_hover} 100%)",
        "btn-primary-hover-gradient": "linear-gradient(180deg, {cta_color} 0%, {cta_hover} 100%)",
      }},
    }},
  }},
  plugins: [],
}};

export default config;
'''
