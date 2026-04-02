import { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { generatePageMetadata } from "@/lib/seo";
import { generateFAQSchema } from "@/lib/schema";
import Hero from "@/components/Hero";
import TrustBar from "@/components/TrustBar";
import CertificationBar from "@/components/CertificationBar";
import Section from "@/components/Section";
import ServiceCard from "@/components/ServiceCard";
import ServiceCarousel from "@/components/ServiceCarousel";
import CalloutCTA from "@/components/CalloutCTA";
import ProcessSteps from "@/components/ProcessSteps";
import EVImageGallery from "@/components/BeforeAfterGallery";
import Testimonials from "@/components/Testimonials";
import LocalSEOBlock from "@/components/LocalSEOBlock";
import FAQAccordion from "@/components/FAQAccordion";
import Schema from "@/components/Schema";

export const metadata: Metadata = generatePageMetadata(siteConfig.pages.home.seo);

export default function HomePage() {
  const { home } = siteConfig.pages;
  const services = siteConfig.services;

  return (
    <>
      {/* Hero */}
      <Hero
        headline={home.hero.headline}
        subheadline={home.hero.subheadline}
        primaryCTA={home.hero.primaryCTA}
        secondaryCTA={home.hero.secondaryCTA}
        phone={siteConfig.business.phone}
      />

      {/* Trust Bar */}
      <TrustBar />

      {/* Certification Bar */}
      <CertificationBar />

      {/* Services Overview */}
      <section aria-labelledby="services-heading" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 id="services-heading" className="text-3xl font-bold text-center text-gray-900 mb-4">
            Our Services
          </h2>
          {home.sections.services_overview && !Array.isArray(home.sections.services_overview) && (
            <p className="text-lg text-gray-600 text-center max-w-3xl mx-auto mb-12">
              {home.sections.services_overview.body ?? ""}
            </p>
          )}
          {/* Mobile: horizontal swipe carousel */}
          <ServiceCarousel services={services.slice(0, 6)} />
          {/* Desktop: standard grid */}
          <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 gap-8">
            {services.slice(0, 6).map((service) => (
              <ServiceCard key={service.slug} service={service} />
            ))}
          </div>
          <div className="text-center mt-10">
            <Link
              href="/services"
              className="inline-flex items-center px-6 py-3 border border-primary-600 text-primary-600 font-semibold rounded-lg hover:bg-primary-50 transition-colors"
            >
              View All Services
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      {home.sections.why_choose_us && !Array.isArray(home.sections.why_choose_us) && (
        <Section
          heading={home.sections.why_choose_us.heading || "Why Choose Us"}
          body={home.sections.why_choose_us.body ?? ""}
          bgColor="gray"
        />
      )}

      {/* Process Preview */}
      {siteConfig.pages.process.steps.length > 0 && (
        <section aria-labelledby="process-heading" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="process-heading" className="text-3xl font-bold text-center text-gray-900 mb-12">
              Our Process
            </h2>
            <ProcessSteps steps={siteConfig.pages.process.steps.slice(0, 4)} />
            <div className="text-center mt-10">
              <Link
                href="/process"
                className="inline-flex items-center px-6 py-3 border border-primary-600 text-primary-600 font-semibold rounded-lg hover:bg-primary-50 transition-colors"
              >
                Learn More About Our Process
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Before & After Gallery */}
      {home.gallery_images.length > 0 && (
        <section aria-labelledby="gallery-heading" className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="gallery-heading" className="text-3xl font-bold text-center text-gray-900 mb-12">
              Before & After
            </h2>
            <EVImageGallery images={home.gallery_images.slice(0, 4)} priorityCount={2} />
          </div>
        </section>
      )}

      {/* Testimonials */}
      {siteConfig.testimonials.length > 0 && (
        <section aria-labelledby="testimonials-heading" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="testimonials-heading" className="text-3xl font-bold text-center text-gray-900 mb-12">
              What Our Clients Say
            </h2>
            <Testimonials testimonials={siteConfig.testimonials.slice(0, 3)} />
          </div>
        </section>
      )}

      {/* Service Area */}
      <LocalSEOBlock />

      {/* FAQ Preview */}
      {siteConfig.pages.faq.faqs.length > 0 && (
        <section aria-labelledby="faq-heading" className="py-16 bg-white">
          <Schema data={generateFAQSchema(siteConfig.pages.faq.faqs.slice(0, 4))} />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="faq-heading" className="text-3xl font-bold text-center text-gray-900 mb-12">
              Frequently Asked Questions
            </h2>
            <FAQAccordion faqs={siteConfig.pages.faq.faqs.slice(0, 4)} />
            <div className="text-center mt-10">
              <Link
                href="/faq"
                className="inline-flex items-center px-6 py-3 border border-primary-600 text-primary-600 font-semibold rounded-lg hover:bg-primary-50 transition-colors"
              >
                View All FAQs
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <CalloutCTA
        headline={`Ready to Get Started?`}
        body={`Contact ${siteConfig.business.name} today for a free consultation.`}
        phone={siteConfig.business.phone}
      />
    </>
  );
}
