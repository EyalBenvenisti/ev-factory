import { siteConfig, ServiceConfig } from "./siteConfig";

function computeAggregateRating() {
  const reviews = siteConfig.testimonials;
  if (!reviews || reviews.length === 0) return undefined;
  const sum = reviews.reduce((acc, r) => acc + (r.rating || 5), 0);
  const avg = (sum / reviews.length).toFixed(1);
  return {
    "@type": "AggregateRating",
    ratingValue: avg,
    reviewCount: reviews.length,
    bestRating: "5",
    worstRating: "1",
  };
}

export function generateLocalBusinessSchema() {
  const social = siteConfig.business.social;
  const sameAs = [social.facebook, social.instagram, social.google_business].filter(Boolean);
  const aggregateRating = computeAggregateRating();

  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteConfig.seo.siteUrl}/#localbusiness`,
    name: siteConfig.business.name,
    telephone: siteConfig.business.phone,
    email: siteConfig.business.email,
    url: siteConfig.seo.siteUrl,
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.business.address.street,
      addressLocality: siteConfig.business.address.city,
      addressRegion: siteConfig.business.address.state,
      postalCode: siteConfig.business.address.zip,
      addressCountry: "US",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: siteConfig.business.geo.lat,
      longitude: siteConfig.business.geo.lng,
    },
    openingHours: siteConfig.business.hours.regular,
    image: `${siteConfig.seo.siteUrl}/opengraph-image`,
    ...(aggregateRating && { aggregateRating }),
    ...(sameAs.length > 0 && { sameAs }),
    areaServed: [
      siteConfig.service_area.primary_city,
      ...siteConfig.service_area.surrounding_areas,
    ].map((area) => ({
      "@type": "City",
      name: area,
    })),
  };
}

export function generateWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.seo.siteUrl}/#website`,
    url: siteConfig.seo.siteUrl,
    name: siteConfig.business.name,
    description: siteConfig.pages.home.seo.description,
    publisher: {
      "@id": `${siteConfig.seo.siteUrl}/#organization`,
    },
  };
}

export function generateOrganizationSchema() {
  const social = siteConfig.business.social;
  const sameAs = [social.facebook, social.instagram, social.google_business].filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteConfig.seo.siteUrl}/#organization`,
    name: siteConfig.business.name,
    url: siteConfig.seo.siteUrl,
    telephone: siteConfig.business.phone,
    email: siteConfig.business.email,
    foundingDate: String(siteConfig.business.founded_year),
    ...(sameAs.length > 0 && { sameAs }),
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.business.address.street,
      addressLocality: siteConfig.business.address.city,
      addressRegion: siteConfig.business.address.state,
      postalCode: siteConfig.business.address.zip,
      addressCountry: "US",
    },
  };
}

export function generateServiceSchema(service: ServiceConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: service.schema.serviceType,
    description: service.schema.description,
    provider: {
      "@type": "LocalBusiness",
      name: siteConfig.business.name,
      telephone: siteConfig.business.phone,
      url: siteConfig.seo.siteUrl,
    },
    areaServed: {
      "@type": "City",
      name: siteConfig.service_area.primary_city,
    },
  };
}

export function generateFAQSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function generateBreadcrumbSchema(
  items: { name: string; url: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteConfig.seo.siteUrl}${item.url}`,
    })),
  };
}

export function generateArticleSchema(post: {
  title: string;
  date: string;
  excerpt: string;
  slug: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    image: `${siteConfig.seo.siteUrl}/blog/${post.slug}/opengraph-image`,
    author: {
      "@type": "Organization",
      name: siteConfig.business.name,
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.business.name,
      url: siteConfig.seo.siteUrl,
      logo: {
        "@type": "ImageObject",
        url: `${siteConfig.seo.siteUrl}/opengraph-image`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteConfig.seo.siteUrl}/blog/${post.slug}`,
    },
  };
}

/**
 * Generate Review structured data for a service page.
 * Uses the service's own reviews if available, otherwise falls back
 * to global testimonials and builds an AggregateRating.
 */
export function generateReviewSchema(service: ServiceConfig) {
  const reviews = service.reviews || [];
  if (reviews.length === 0) return undefined;

  const sum = reviews.reduce((acc, r) => acc + (r.rating || 5), 0);
  const avg = (sum / reviews.length).toFixed(1);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: service.name,
    description: service.schema?.description || service.seo?.description,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: avg,
      reviewCount: reviews.length,
      bestRating: "5",
      worstRating: "1",
    },
    review: reviews.slice(0, 5).map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.name },
      reviewRating: {
        "@type": "Rating",
        ratingValue: String(r.rating || 5),
        bestRating: "5",
      },
      reviewBody: r.text,
    })),
  };
}
