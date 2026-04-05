import { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/lib/siteConfig";
import { generatePageMetadata } from "@/lib/seo";
import { generateServiceSchema, generateBreadcrumbSchema, generateFAQSchema, generateReviewSchema } from "@/lib/schema";
import Hero from "@/components/Hero";
import SectionRenderer from "@/components/SectionRenderer";
import InlineCTA from "@/components/InlineCTA";
import CalloutCTA from "@/components/CalloutCTA";
import Breadcrumbs from "@/components/Breadcrumbs";
import EVImageGallery from "@/components/BeforeAfterGallery";
import FAQAccordion from "@/components/FAQAccordion";
import Testimonials from "@/components/Testimonials";
import ServiceCard from "@/components/ServiceCard";
import ServiceCarousel from "@/components/ServiceCarousel";
import CertificationBar from "@/components/CertificationBar";
import Schema from "@/components/Schema";

interface ServicePageProps {
  params: { slug: string };
}

export function generateStaticParams() {
  return siteConfig.services.map((service) => ({
    slug: service.slug,
  }));
}

export function generateMetadata({ params }: ServicePageProps): Metadata {
  const service = siteConfig.services.find((s) => s.slug === params.slug);
  if (!service) return {};
  return generatePageMetadata(service.seo);
}

/* ── Scenario Page Layout ─────────────────────────────────────────── */
function ScenarioServicePage({ service }: { service: typeof siteConfig.services[0] }) {
  const crossLinkedServices = siteConfig.services.filter((s) =>
    service.cross_links.some((link) => link.href === `/services/${s.slug}`)
  );

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Services", href: "/services" },
    { label: service.name, href: `/services/${service.slug}` },
  ];

  return (
    <>
      <Schema data={generateServiceSchema(service)} />
      <Schema
        data={generateBreadcrumbSchema(
          breadcrumbItems.map((item) => ({ name: item.label, url: item.href }))
        )}
      />
      {service.faqs.length > 0 && (
        <Schema data={generateFAQSchema(service.faqs)} />
      )}
      {generateReviewSchema(service) && (
        <Schema data={generateReviewSchema(service)!} />
      )}

      <Breadcrumbs items={breadcrumbItems} />

      {/* Empathy-First Hero */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white py-16 md:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {service.buyer_segment && (
            <p className="text-primary-200 text-sm font-semibold uppercase tracking-wider mb-4">
              For {service.buyer_segment}
            </p>
          )}
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 leading-tight">
            {service.hero.headline}
          </h1>
          <p className="text-lg md:text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            {service.hero.subheadline}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href={`tel:${siteConfig.business.phone.replace(/[^\d+]/g, "")}`}
              className="inline-flex items-center justify-center px-8 py-4 bg-cta text-cta-text font-bold rounded-lg hover:bg-cta-hover transition-colors text-lg"
            >
              📞 Call Now: {siteConfig.business.phone}
            </a>
            <a
              href="/contact"
              className="inline-flex items-center justify-center px-8 py-4 border-2 border-white text-white font-semibold rounded-lg hover:bg-white/10 transition-colors"
            >
              {siteConfig.ctaLabel || "Get a Free Assessment"}
            </a>
          </div>
        </div>
      </section>

      {/* Certification Bar */}
      <CertificationBar />

      {/* Action Checklist */}
      {service.checklist && service.checklist.length > 0 && (
        <section aria-labelledby="checklist-heading" className="py-16 bg-white">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="checklist-heading" className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
              What You Should Do Right Now
            </h2>
            <p className="text-gray-600 mb-8">Follow these steps to protect your property while you wait for our team:</p>
            <ol className="space-y-4">
              {service.checklist.map((step, idx) => (
                <li key={idx} className="flex gap-4 items-start">
                  <span className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-sm">
                    {idx + 1}
                  </span>
                  <p className="text-gray-700 text-lg pt-0.5">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Our Solutions */}
      {service.solutions && service.solutions.length > 0 && (
        <section aria-labelledby="solutions-heading" className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="solutions-heading" className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-4">
              Our Solutions
            </h2>
            <p className="text-center text-gray-600 mb-10 max-w-2xl mx-auto">
              How {siteConfig.business.name} resolves {service.name.toLowerCase()} for {siteConfig.service_area.primary_city} homeowners.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {service.solutions.slice(0, 3).map((solution, idx) => (
                <div key={idx} className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 text-center">
                  {solution.icon && (
                    <div className="text-4xl mb-4">{solution.icon}</div>
                  )}
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{solution.title}</h3>
                  <p className="text-gray-600">{solution.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Content Sections */}
      {service.sections.map((section, idx) => (
        <SectionRenderer
          key={idx}
          section={section}
          bgColor={idx % 2 === 0 ? "gray" : "white"}
        />
      ))}

      {/* Inline FAQs */}
      {service.faqs.length > 0 && (
        <section aria-labelledby="scenario-faq-heading" className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="scenario-faq-heading" className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
              Common Questions
            </h2>
            <FAQAccordion faqs={service.faqs} />
          </div>
        </section>
      )}

      {/* Reviews (if any) */}
      {service.reviews.length > 0 && (
        <section aria-labelledby="scenario-reviews-heading" className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="scenario-reviews-heading" className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-8">
              What Our Customers Say
            </h2>
            <Testimonials testimonials={service.reviews.slice(0, 2)} />
          </div>
        </section>
      )}

      {/* Related Services */}
      {crossLinkedServices.length > 0 && (
        <section aria-labelledby="related-scenario-heading" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="related-scenario-heading" className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-12">
              Related Services
            </h2>
            <ServiceCarousel services={crossLinkedServices} />
            <div className="hidden md:grid grid-cols-1 md:grid-cols-3 gap-8">
              {crossLinkedServices.map((s) => (
                <ServiceCard key={s.slug} service={s} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Segment-Specific CTA */}
      <section className="bg-primary-900 text-white py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Ready for Professional {service.name}?
          </h2>
          <p className="text-primary-200 mb-8 text-lg">
            {siteConfig.business.name} serves {siteConfig.service_area.primary_city} and
            surrounding areas in {siteConfig.service_area.region_name}. Call us now for a free assessment.
          </p>
          <a
            href={`tel:${siteConfig.business.phone.replace(/[^\d+]/g, "")}`}
            className="inline-flex items-center px-10 py-4 bg-cta text-cta-text font-bold text-lg rounded-lg hover:bg-cta-hover transition-colors"
          >
            📞 {siteConfig.business.phone}
          </a>
        </div>
      </section>
    </>
  );
}

/* ── Standard Service Page Layout ─────────────────────────────────── */
export default function ServicePage({ params }: ServicePageProps) {
  const service = siteConfig.services.find((s) => s.slug === params.slug);
  if (!service) notFound();

  // Route scenario-tier services to the scenario layout
  if (service.tier === "scenario") {
    return <ScenarioServicePage service={service} />;
  }

  const crossLinkedServices = siteConfig.services.filter((s) =>
    service.cross_links.some((link) => link.href === `/services/${s.slug}`)
  );

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Services", href: "/services" },
    { label: service.name, href: `/services/${service.slug}` },
  ];

  return (
    <>
      <Schema data={generateServiceSchema(service)} />
      <Schema
        data={generateBreadcrumbSchema(
          breadcrumbItems.map((item) => ({ name: item.label, url: item.href }))
        )}
      />
      {service.faqs.length > 0 && (
        <Schema data={generateFAQSchema(service.faqs)} />
      )}
      {generateReviewSchema(service) && (
        <Schema data={generateReviewSchema(service)!} />
      )}

      <Breadcrumbs items={breadcrumbItems} />

      <Hero
        headline={service.hero.headline}
        subheadline={service.hero.subheadline}
        phone={siteConfig.business.phone}
      />

      {/* Certification Bar */}
      <CertificationBar />

      {/* Our Solutions */}
      {service.solutions && service.solutions.length > 0 && (
        <section aria-labelledby="solutions-heading" className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="solutions-heading" className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-4">
              Our Solutions
            </h2>
            <p className="text-center text-gray-600 mb-10 max-w-2xl mx-auto">
              How {siteConfig.business.name} resolves {service.name.toLowerCase()} for {siteConfig.service_area.primary_city} homeowners.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {service.solutions.slice(0, 3).map((solution, idx) => (
                <div key={idx} className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 text-center">
                  {solution.icon && (
                    <div className="text-4xl mb-4">{solution.icon}</div>
                  )}
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{solution.title}</h3>
                  <p className="text-gray-600">{solution.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Service Content Sections with inline CTAs */}
      {service.sections.map((section, idx) => (
        <div key={idx}>
          <SectionRenderer
            section={section}
            bgColor={idx % 2 === 0 ? "white" : "gray"}
          />
          {/* Inline CTA after section 2 (Signs) */}
          {idx === 1 && (
            <InlineCTA
              phone={siteConfig.business.phone}
              text={`Seeing these signs? Call ${siteConfig.business.name} for a free assessment.`}
            />
          )}
          {/* Gallery after section 4 (Local Risk) — breaks up text, adds visual proof */}
          {idx === 3 && service.images.gallery.length > 0 && (
            <section aria-labelledby="service-gallery-heading" className="py-16 bg-gray-50">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 id="service-gallery-heading" className="text-3xl font-bold text-center text-gray-900 mb-12">
                  Our Work
                </h2>
                <EVImageGallery images={service.images.gallery} />
              </div>
            </section>
          )}
          {/* Inline CTA after section 6 (Insurance) */}
          {idx === 5 && (
            <InlineCTA
              phone={siteConfig.business.phone}
              text="Questions about cost or insurance? We'll walk you through it."
              ctaLabel={`Call ${siteConfig.business.phone}`}
            />
          )}
        </div>
      ))}

      {/* Fallback gallery if fewer than 4 sections */}
      {service.sections.length < 4 && service.images.gallery.length > 0 && (
        <section aria-labelledby="service-gallery-heading-fb" className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="service-gallery-heading-fb" className="text-3xl font-bold text-center text-gray-900 mb-12">
              Our Work
            </h2>
            <EVImageGallery images={service.images.gallery} />
          </div>
        </section>
      )}

      {/* Service FAQs */}
      {service.faqs.length > 0 && (
        <section aria-labelledby="service-faq-heading" className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="service-faq-heading" className="text-3xl font-bold text-center text-gray-900 mb-4">
              {service.name} FAQ
            </h2>
            <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
              Common questions about {service.name.toLowerCase()} answered by our team.
            </p>
            <FAQAccordion faqs={service.faqs} />
          </div>
        </section>
      )}

      {/* Service Reviews */}
      {service.reviews.length > 0 && (
        <section aria-labelledby="service-reviews-heading" className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="service-reviews-heading" className="text-3xl font-bold text-center text-gray-900 mb-4">
              What Our Customers Say
            </h2>
            <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
              Real reviews from {siteConfig.service_area.primary_city} homeowners who used our {service.name.toLowerCase()} services.
            </p>
            <Testimonials testimonials={service.reviews} />
          </div>
        </section>
      )}

      {/* Related Services */}
      {crossLinkedServices.length > 0 && (
        <section aria-labelledby="related-services-heading" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="related-services-heading" className="text-3xl font-bold text-center text-gray-900 mb-12">
              Related Services
            </h2>
            <ServiceCarousel services={crossLinkedServices} />
            <div className="hidden md:grid grid-cols-1 md:grid-cols-3 gap-8">
              {crossLinkedServices.map((s) => (
                <ServiceCard key={s.slug} service={s} />
              ))}
            </div>
          </div>
        </section>
      )}

      <CalloutCTA
        headline={`Need ${service.name}?`}
        body={`Contact ${siteConfig.business.name} for professional ${service.name.toLowerCase()} in ${siteConfig.service_area.primary_city} and surrounding areas.`}
        phone={siteConfig.business.phone}
      />
    </>
  );
}
