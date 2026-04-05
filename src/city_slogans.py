"""
City slogans for all 10 Minneapolis-area EV Charger sites.
Each slogan is local, energetic, and EV-forward.
"""

CITY_SLOGAN_MAP: dict[str, str] = {
    "minneapolis":     "Minneapolis's EV Charging Experts",
    "eden-prairie":    "Eden Prairie Powered by EVs",
    "bloomington":     "Bloomington's Most Trusted EV Installer",
    "edina":           "Edina's Certified EV Charging Specialists",
    "minnetonka":      "Lake Area Homes, Charged Up",
    "plymouth":        "Plymouth Plugged In — Properly",
    "richfield":       "Richfield's Affordable EV Charger Pros",
    "burnsville":      "Burnsville Charged — Permitted & Rebate-Ready",
    "maple-grove":     "Maple Grove's Go-To EV Installer",
    "st-louis-park":   "St. Louis Park, Plugged In Right",
}

DEFAULT_SLOGAN = "Your Local EV Charging Specialists"


def get_slogan_for_site(site_slug: str) -> dict[str, str]:
    """
    Return the slogan for a site based on its slug.

    The site_slug is like 'minneapolis-ev-charger' or 'eden-prairie-ev-charger'.
    We strip the vertical suffix to find the city key.

    Returns:
        dict with 'city' and 'slogan' keys.
    """
    slug = site_slug.lower().strip()
    for suffix in ("-ev-charger",):
        if slug.endswith(suffix):
            city_key = slug[: -len(suffix)]
            break
    else:
        city_key = slug

    slogan = CITY_SLOGAN_MAP.get(city_key, DEFAULT_SLOGAN)
    return {"city": city_key, "slogan": slogan}
