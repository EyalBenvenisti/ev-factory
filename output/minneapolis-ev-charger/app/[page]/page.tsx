import { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/lib/siteConfig";
import { generatePageMetadata } from "@/lib/seo";
import { generateFAQSchema } from "@/lib/schema";
import Hero from "@/components/Hero";
import Section from "@/components/Section";
import CalloutCTA from "@/components/CalloutCTA";
import Breadcrumbs from "@/components/Breadcrumbs";
import FAQAccordion from "@/components/FAQAccordion";
import ProcessSteps from "@/components/ProcessSteps";
import Testimonials from "@/components/Testimonials";
import LocalSEOBlock from "@/components/LocalSEOBlock";
import ServiceCard from "@/components/ServiceCard";
import Schema from "@/components/Schema";
import PageLayout from "@/components/PageLayout";

// Map of valid page slugs to their config keys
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

interface StaticPageProps {
  params: { page: string };
}

export function generateStaticParams() {
  return Object.keys(PAGE_MAP).map((page) => ({ page }));
}

export function generateMetadata({ params }: StaticPageProps): Metadata {
  const configKey = PAGE_MAP[params.page];
  if (!configKey) return {};

  const pageConfig = (siteConfig.pages as Record<string, unknown>)[configKey] as
    | { seo: { title: string; description: string; keywords: string[]; noindex?: boolean } }
    | undefined;

  if (!pageConfig?.seo) return {};
  return generatePageMetadata(pageConfig.seo);
}

export default function StaticPage({ params }: StaticPageProps) {
  const configKey = PAGE_MAP[params.page];
  if (!configKey) notFound();

  const pageLabel =
    params.page
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: pageLabel, href: `/${params.page}` },
  ];

  // === Services Index Page ===
  if (configKey === "services_index") {
    const pageData = siteConfig.pages.services_index;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={pageData?.hero.headline || "Our Services"}
          subheadline={pageData?.hero.subheadline || `Professional services from ${siteConfig.business.name}`}
          phone={siteConfig.business.phone}
        />
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="sr-only">All Services</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {siteConfig.services.map((service) => (
                <ServiceCard key={service.slug} service={service} />
              ))}
            </div>
          </div>
        </section>
        <CalloutCTA
          headline="Need a Service?"
          body={`Contact ${siteConfig.business.name} today.`}
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === About Page ===
  if (configKey === "about") {
    const about = siteConfig.pages.about;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={about.hero.headline}
          subheadline={about.hero.subheadline}
          phone={siteConfig.business.phone}
        />

        {/* Slogan showcase */}
        {siteConfig.business.slogan && (
          <section className="py-16 bg-primary-900 text-white">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
              <p className="text-3xl md:text-5xl font-bold italic tracking-wide text-accent-400 mb-8">
                &ldquo;{siteConfig.business.slogan}&rdquo;
              </p>
              {siteConfig.business.slogan_story && (
                <p className="text-lg md:text-xl text-primary-100 leading-relaxed max-w-3xl mx-auto">
                  {siteConfig.business.slogan_story}
                </p>
              )}
            </div>
          </section>
        )}

        {about.sections?.map((section, idx) => (
          <Section
            key={idx}
            heading={section.heading}
            body={section.body ?? ""}
            bgColor={idx % 2 === 0 ? "white" : "gray"}
          />
        ))}

        {/* Team grid — merged from former team page */}
        {about.show_team && siteConfig.team.length > 0 && (
          <section aria-labelledby="about-team-heading" className="py-16 bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <h2 id="about-team-heading" className="text-3xl font-bold text-center text-gray-900 mb-12">
                Meet Our Team
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                {siteConfig.team.map((member, idx) => (
                  <div key={idx} className="bg-white rounded-xl p-8 shadow-sm border border-gray-100">
                    <h3 className="text-2xl font-bold text-gray-900 mb-1">{member.name}</h3>
                    <p className="text-primary-600 font-medium mb-4">{member.role}</p>
                    <p className="text-gray-600 mb-4">{member.bio}</p>
                    {member.certifications.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {member.certifications.map((cert, i) => (
                          <span
                            key={i}
                            className="bg-primary-100 text-primary-800 text-sm px-3 py-1 rounded-full"
                          >
                            {cert}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <CalloutCTA
          headline={`Contact ${siteConfig.business.name}`}
          body="Get in touch with our team today."
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === FAQ Page ===
  if (configKey === "faq") {
    const faq = siteConfig.pages.faq;
    return (
      <>
        <Schema data={generateFAQSchema(faq.faqs)} />
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={faq.hero.headline}
          subheadline={faq.hero.subheadline}
          phone={siteConfig.business.phone}
        />
        <section className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <FAQAccordion faqs={faq.faqs} />
          </div>
        </section>
        <CalloutCTA
          headline="Still Have Questions?"
          body={`Call ${siteConfig.business.name} — we're happy to help.`}
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === Process Page ===
  if (configKey === "process") {
    const process = siteConfig.pages.process;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={process.hero.headline}
          subheadline={process.hero.subheadline}
          phone={siteConfig.business.phone}
        />
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="sr-only">Installation Steps</h2>
            <ProcessSteps steps={process.steps} />
          </div>
        </section>
        <CalloutCTA
          headline="Ready to Get Started?"
          body={`Contact ${siteConfig.business.name} for a free assessment.`}
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === Reviews Page ===
  if (configKey === "reviews") {
    const reviews = siteConfig.pages.reviews;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={reviews.hero.headline}
          subheadline={reviews.hero.subheadline}
          phone={siteConfig.business.phone}
        />
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Testimonials testimonials={siteConfig.testimonials} />
          </div>
        </section>
        <CalloutCTA
          headline="Experience the Difference"
          body={`Join our satisfied customers. Contact ${siteConfig.business.name} today.`}
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === Why Choose Us ===
  if (configKey === "why_choose_us") {
    const page = siteConfig.pages.why_choose_us;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={page.hero.headline}
          subheadline={page.hero.subheadline}
          phone={siteConfig.business.phone}
        />
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {page.differentiators.map((d, idx) => (
                <div key={idx} className="bg-gray-50 rounded-xl p-8 text-center">
                  {d.icon && (
                    <div className="text-4xl mb-4">{d.icon}</div>
                  )}
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{d.title}</h3>
                  <p className="text-gray-600">{d.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <CalloutCTA
          headline={`Choose ${siteConfig.business.name}`}
          body="Trusted professionals serving your community."
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === Service Area Page ===
  if (configKey === "service_area") {
    const page = siteConfig.pages.service_area;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={page.hero.headline}
          subheadline={page.hero.subheadline}
          phone={siteConfig.business.phone}
        />
        <LocalSEOBlock />
        <CalloutCTA
          headline={`Serving ${siteConfig.service_area.region_name}`}
          body={`Contact ${siteConfig.business.name} for service in your area.`}
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === Insurance Claims Page ===
  if (configKey === "rebates_incentives") {
    const page = siteConfig.pages.rebates_incentives;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={page.hero.headline}
          subheadline={page.hero.subheadline}
          phone={siteConfig.business.phone}
        />
        {page.sections.map((section, idx) => (
          <Section
            key={idx}
            heading={section.heading}
            body={section.body ?? ""}
            bgColor={idx % 2 === 0 ? "white" : "gray"}
          />
        ))}
        <CalloutCTA
          headline="Need Help With Your Claim?"
          body={`${siteConfig.business.name} works directly with your insurance company.`}
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === Licenses & Certifications Page ===
  if (configKey === "licenses_certifications") {
    const page = siteConfig.pages.licenses_certifications;
    return (
      <>
        <Breadcrumbs items={breadcrumbs} />
        <Hero
          headline={page.hero.headline}
          subheadline={page.hero.subheadline}
          phone={siteConfig.business.phone}
        />
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {page.certifications.map((cert, idx) => (
                <div key={idx} className="bg-gray-50 rounded-xl p-8 border border-gray-200">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{cert.name}</h3>
                  <p className="text-primary-600 text-sm font-medium mb-3">{cert.issuer}</p>
                  <p className="text-gray-600">{cert.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <CalloutCTA
          headline="Licensed & Certified Professionals"
          body={`Trust ${siteConfig.business.name} for certified service.`}
          phone={siteConfig.business.phone}
        />
      </>
    );
  }

  // === Privacy Policy ===
  if (configKey === "privacy_policy") {
    const page = siteConfig.pages.privacy_policy;
    return (
      <PageLayout title="Privacy Policy">
        <div className="prose prose-lg max-w-4xl mx-auto px-4 py-16 whitespace-pre-line">
          {page.content}
        </div>
      </PageLayout>
    );
  }

  // === Terms of Use ===
  if (configKey === "terms_of_use") {
    const page = siteConfig.pages.terms_of_use;
    return (
      <PageLayout title="Terms of Use">
        <div className="prose prose-lg max-w-4xl mx-auto px-4 py-16 whitespace-pre-line">
          {page.content}
        </div>
      </PageLayout>
    );
  }

  notFound();
}
