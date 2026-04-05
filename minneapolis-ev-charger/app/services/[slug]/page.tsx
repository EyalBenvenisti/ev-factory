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
import RecentInstallsCarousel from "@/components/RecentInstallsCarousel";
import FAQAccordion from "@/components/FAQAccordion";
import Testimonials from "@/components/Testimonials";
import ServiceCard from "@/components/ServiceCard";
import ServiceCarousel from "@/components/ServiceCarousel";
import CertificationBar from "@/components/CertificationBar";

import ProcessSteps from "@/components/ProcessSteps";
import StickyMobileCTA from "@/components/StickyMobileCTA";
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

/* ── Per-service hero bullet points ───────────────────────────────── */
const SERVICE_BULLETS: Record<string, string[]> = {
  "home-ev-charger-installation": [
    "Level 2 charging — up to 8× faster than a standard outlet",
    "All major brands: ChargePoint, Emporia, Wallbox & more",
    "Full permit filing & utility rebate paperwork handled",
    "Installed in one visit — same-week scheduling available",
  ],
  "tesla-wall-connector-installation": [
    "Official Tesla Wall Connector Gen 3 installation",
    "Up to 48A / 11.5 kW — adds ~44 miles of range per hour",
    "Wi-Fi enabled — remote monitoring & software updates",
    "Paired with Tesla app for real-time charge tracking",
  ],
  "panel-upgrade-for-ev-charger": [
    "200A service upgrades to support Level 2 charging",
    "Code-compliant dedicated 50A or 60A EVSE circuit",
    "Coordinates directly with Xcel Energy for meter upgrades",
    "Protects your home — no overloaded breakers or fire risk",
  ],
  "ev-charger-permit-and-inspection": [
    "We pull all permits — you never visit a city office",
    "Meets Minneapolis & Hennepin County electrical code",
    "Final inspection scheduled & passed before we leave",
    "Permit records kept on file for future home resale",
  ],
  "ev-charger-repair-service": [
    "Diagnose & repair all EVSE brands — no guesswork",
    "GFCI faults, connector failures & firmware issues fixed",
    "Same-day service for most Minneapolis metro calls",
    "Written repair report provided after every job",
  ],
  "ev-readiness-inspection": [
    "Full panel & wiring assessment before you buy an EV",
    "Written report: what you need, cost estimate included",
    "Identifies rebate eligibility on the spot",
    "No upsell pressure — just honest expert advice",
  ],
  "rebate-and-utility-program-assistance": [
    "Up to $500 Xcel Energy rebate — we file the paperwork",
    "Federal 30C tax credit guidance (up to $1,000)",
    "Dakota Electric & Connexus program enrollment help",
    "Most customers save $800–$1,500 after incentives",
  ],
  "hyundai-kia-ev-charger-installation": [
    "Optimised for IONIQ 5 / 6, EV6, EV9 & Niro EV",
    "800V ultra-fast charging at home — proper circuit sizing",
    "Cold-weather preconditioning support — MN winters ready",
    "Charger paired & tested with your vehicle before we leave",
  ],
  "rv-and-high-power-outlet-installation": [
    "NEMA 14-50 & TT-30 outlets for RVs, boats & generators",
    "Dedicated 50A circuits installed to code",
    "Garage, driveway & outdoor weatherproof installations",
    "Doubles as an EV charging outlet — dual-purpose value",
  ],
  "two-ev-household-dual-charger": [
    "Two independent Level 2 circuits — charge both EVs overnight",
    "Load-sharing / power-sharing systems to avoid panel upgrades",
    "Works with any brand mix: Tesla, Ford, Rivian, GM & more",
    "Single visit installation — both chargers up and running",
  ],
  "ford-f150-lightning-charger-installation": [
    "80A / 19.2 kW Charge Station Pro — max Lightning speed",
    "Intelligent Backup Power wiring for whole-home outage cover",
    "48-amp Ford Connected Charge Station option available",
    "Panel assessment included — 131 kWh battery demands headroom",
  ],
};

const DEFAULT_BULLETS = [
  "Licensed Minneapolis electricians — 7+ years EV experience",
  "Permit-managed from start to final inspection",
  "Xcel Energy & federal rebate assistance included",
  "Same-week scheduling — free on-site estimate",
];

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

      <Hero
        headline={service.hero.headline}
        subheadline={service.hero.subheadline}
        image={{ src: `/ev-images/svc-${service.slug}.webp`, alt: service.name }}
        phone={siteConfig.business.phone}
        priceBadge="Free on-site estimate · No obligation"
      />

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

      {/* Content Sections — bg driven by section type, not index */}
      {service.sections.map((section, idx) => {
        // highlight/steps own their bg; text sections alternate white/gray
        const textBg = idx % 2 === 0 ? "white" : "gray";
        const bg = (section.type === "highlight" || section.type === "steps" || section.type === "checklist")
          ? "white" // component ignores this and applies its own bg
          : textBg;
        return (
          <SectionRenderer
            key={idx}
            section={section}
            bgColor={bg as "white" | "gray"}
          />
        );
      })}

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
            <Testimonials testimonials={service.reviews.slice(0, 3)} />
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

      <StickyMobileCTA phone={siteConfig.business.phone} />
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
        image={{ src: `/ev-images/svc-${service.slug}.webp`, alt: service.name }}
        phone={siteConfig.business.phone}
        priceBadge="Free on-site estimate · No obligation"
        bullets={SERVICE_BULLETS[service.slug] ?? DEFAULT_BULLETS}
      />

      {/* Certification Bar */}
      <CertificationBar />

      {/* How It Works */}
      <section aria-labelledby="how-it-works-heading" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 id="how-it-works-heading" className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-4">
            How It Works
          </h2>
          <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
            From first call to final inspection — here’s what to expect when you book with us.
          </p>
          <ProcessSteps steps={[
            { title: "Free Site Assessment", description: "We visit your home, evaluate your electrical panel, and confirm the right charger and circuit for your setup. No obligation." },
            { title: "Permit & Scheduling", description: "We pull all required permits with the City of Minneapolis and schedule your install — typically within the same week." },
            { title: "Professional Installation", description: "Our EVITP-certified electricians install your Level 2 charger cleanly and to code. Most jobs are done in a single visit." },
            { title: "Inspection & Rebates", description: "We coordinate the final city inspection and file your Xcel Energy rebate paperwork so you maximise your savings." },
          ]} />
        </div>
      </section>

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
      {(() => {
        const firstCTA  = Math.floor(service.sections.length / 3);
        const secondCTA = Math.floor(service.sections.length * 2 / 3);
        let textSectionCount = 0;
        return service.sections.map((section, idx) => {
          // Only text sections alternate white/gray; typed sections use their own fixed bg
          let bgColor: "white" | "gray" = "white";
          if (!section.type || section.type === "text") {
            bgColor = textSectionCount % 2 === 0 ? "white" : "gray";
            textSectionCount++;
          }
          return (
            <div key={idx}>
              <SectionRenderer section={section} bgColor={bgColor} />
              {idx === firstCTA && (
                <InlineCTA
                  phone={siteConfig.business.phone}
                  text={`Ready to get started? Call ${siteConfig.business.name} for a free assessment.`}
                />
              )}
              {idx === secondCTA && (
                <InlineCTA
                  phone={siteConfig.business.phone}
                  text="Questions about cost or rebates? We'll walk you through it."
                  ctaLabel={`Call ${siteConfig.business.phone}`}
                />
              )}
            </div>
          );
        });
      })()}

      {/* Gallery — fixed position after all content sections */}
      <section aria-labelledby="service-gallery-heading" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 id="service-gallery-heading" className="text-3xl font-bold text-center text-gray-900 mb-4">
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
            <Testimonials testimonials={service.reviews.slice(0, 3)} />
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

      <StickyMobileCTA phone={siteConfig.business.phone} />
    </>
  );
}
