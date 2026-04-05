import { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { generatePageMetadata } from "@/lib/seo";
import { generateFAQSchema } from "@/lib/schema";
import Hero from "@/components/Hero";

import CertificationBar from "@/components/CertificationBar";
import Section from "@/components/Section";
import ServiceCard from "@/components/ServiceCard";
import ServiceCarousel from "@/components/ServiceCarousel";
import CalloutCTA from "@/components/CalloutCTA";
import ProcessSteps from "@/components/ProcessSteps";
import RecentInstallsCarousel from "@/components/RecentInstallsCarousel";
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
        image={{ src: "/ev-images/hero-home.webp", alt: "Minneapolis EV charger installation" }}
        primaryCTA={{ label: "Calculate Your Cost", href: "/ev-cost-calculator" }}
        secondaryCTA={home.hero.secondaryCTA}
        phone={siteConfig.business.phone}
        bullets={[
          "Same-day quotes — response in under 2 hours",
          "Permit-managed start to finish, no hassle",
          "Xcel Energy & federal rebate assistance included",
          "Licensed MN electricians, 7+ years EV installs",
        ]}
      />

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

      {/* Trust Bar */}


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

      {/* Recently Installed */}
      <section aria-labelledby="recent-installs-heading" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 id="recent-installs-heading" className="text-3xl font-bold text-center text-gray-900 mb-4">
            Recently Installed
          </h2>
          <p className="text-lg text-gray-600 text-center max-w-2xl mx-auto mb-12">
            A look at recent EV charger installations across the Minneapolis metro area.
          </p>
          <RecentInstallsCarousel
            photos={[
              { src: "/ev-images/carousel-01.webp", alt: "Tesla Model 3 plugged into Wall Connector", caption: "Tesla Model 3 — Wall Connector" },
              { src: "/ev-images/carousel-02.webp", alt: "Tesla Model Y charging with Wall Connector", caption: "Tesla Model Y — Wall Connector" },
              { src: "/ev-images/carousel-03.webp", alt: "Ford F-150 Lightning at home Level 2 charger", caption: "Ford F-150 Lightning — Level 2" },
              { src: "/ev-images/carousel-04.webp", alt: "Rivian R1T plugged into ChargePoint Home Flex", caption: "Rivian R1T — ChargePoint Home Flex" },
              { src: "/ev-images/carousel-05.webp", alt: "Hyundai IONIQ 6 charging on JuiceBox 48", caption: "Hyundai IONIQ 6 — JuiceBox 48" },
              { src: "/ev-images/carousel-06.webp", alt: "Hyundai IONIQ 5 on Emporia Level 2 charger", caption: "Hyundai IONIQ 5 — Emporia Level 2" },
              { src: "/ev-images/carousel-07.webp", alt: "Kia EV6 plugged into Wallbox Pulsar Plus", caption: "Kia EV6 — Wallbox Pulsar Plus" },
              { src: "/ev-images/carousel-08.webp", alt: "Chevrolet Bolt EV at Level 2 outlet", caption: "Chevy Bolt EV — Level 2" },
              { src: "/ev-images/carousel-09.webp", alt: "BMW iX connected to BMW Wallbox", caption: "BMW iX — BMW Wallbox" },
              { src: "/ev-images/carousel-10.webp", alt: "Mercedes EQS at Mercedes Wallbox charger", caption: "Mercedes EQS — Mercedes Wallbox" },
              { src: "/ev-images/carousel-11.webp", alt: "Volvo XC40 Recharge on Eaton Level 2", caption: "Volvo XC40 Recharge — Eaton Level 2" },
              { src: "/ev-images/carousel-12.webp", alt: "Audi Q4 e-tron at Bosch Level 2 charger", caption: "Audi Q4 e-tron — Bosch Level 2" },
              { src: "/ev-images/carousel-13.webp", alt: "Volkswagen ID.4 plugged into Electrify Home", caption: "VW ID.4 — Electrify Home" },
              { src: "/ev-images/carousel-14.webp", alt: "Porsche Taycan at Porsche Home Charger", caption: "Porsche Taycan — Home Charger" },
              { src: "/ev-images/carousel-15.webp", alt: "Lucid Air connected to Lucid Home Charging", caption: "Lucid Air — Home Charging" },
            ]}
          />
        </div>
      </section>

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

      {/* Service Area */}
      <LocalSEOBlock />

      {/* CTA */}
      <CalloutCTA
        headline={`Ready to Get Started?`}
        body={`Contact ${siteConfig.business.name} today for a free consultation.`}
        phone={siteConfig.business.phone}
      />
    </>
  );
}
