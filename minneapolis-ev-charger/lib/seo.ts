import { Metadata } from "next";
import { siteConfig, SeoMeta } from "./siteConfig";

export function generatePageMetadata(seo: SeoMeta): Metadata {
  // Auto-generate canonical from seo.canonical path or siteUrl root
  const canonicalPath = seo.canonical || undefined;
  const canonicalUrl = canonicalPath
    ? `${siteConfig.seo.siteUrl}${canonicalPath}`
    : siteConfig.seo.siteUrl;

  // Note: OG images are handled by Next.js convention-based opengraph-image.tsx files
  // in each route segment. No need to specify images here.
  const metadata: Metadata = {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: canonicalUrl,
      siteName: siteConfig.business.name,
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
    },
    alternates: { canonical: canonicalUrl },
  };

  if (seo.noindex) {
    metadata.robots = {
      index: false,
      follow: false,
    };
  }

  return metadata;
}

export function generateSiteMetadata(): Metadata {
  // OG images are handled by Next.js convention-based opengraph-image.tsx files.
  return {
    metadataBase: new URL(siteConfig.seo.siteUrl),
    title: {
      default: siteConfig.business.name,
      template: `%s | ${siteConfig.business.name}`,
    },
    description: siteConfig.pages.home.seo.description,
    keywords: siteConfig.seo.defaultKeywords,
    openGraph: {
      type: "website",
      locale: "en_US",
      url: siteConfig.seo.siteUrl,
      siteName: siteConfig.business.name,
    },
    twitter: {
      card: "summary_large_image",
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}
