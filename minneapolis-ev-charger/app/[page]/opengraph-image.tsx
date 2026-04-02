import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/siteConfig";
import { BrandCardOG, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image-utils";

// Map of valid page slugs (same as page.tsx)
const PAGE_MAP: Record<string, string> = {
  about: "about",
  faq: "faq",
  process: "process",
  reviews: "reviews",
  "why-choose-us": "why_choose_us",
  "service-area": "service_area",
  "rebates-incentives": "rebates_incentives",
  "licenses-certifications": "licenses_certifications",
  "privacy-policy": "privacy_policy",
  "terms-of-use": "terms_of_use",
  services: "services_index",
};

// Friendly labels for OG images
const PAGE_LABELS: Record<string, string> = {
  about: "About Us",
  faq: "FAQ",
  process: "Our Process",
  reviews: "Customer Reviews",
  "why-choose-us": "Why Choose Us",
  "service-area": "Service Area",
  "rebates-incentives": "Rebates & Incentives",
  "licenses-certifications": "Licenses & Certifications",
  "privacy-policy": "Privacy Policy",
  "terms-of-use": "Terms of Use",
  services: "Our Services",
};

export function generateStaticParams() {
  return Object.keys(PAGE_MAP).map((page) => ({ page }));
}

export const alt = "Page preview";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OGImage({ params }: { params: { page: string } }) {
  const configKey = PAGE_MAP[params.page];

  // Try to get a page-specific title from siteConfig
  let title = PAGE_LABELS[params.page] || params.page;
  if (configKey) {
    const pageConfig = (siteConfig.pages as Record<string, unknown>)[configKey] as
      | { seo?: { title?: string } }
      | undefined;
    if (pageConfig?.seo?.title) {
      title = pageConfig.seo.title;
    }
  }

  return new ImageResponse(
    (
      <BrandCardOG
        title={title}
        subtitle={siteConfig.business.name}
        pageLabel={PAGE_LABELS[params.page] || undefined}
      />
    ),
    { ...size }
  );
}
