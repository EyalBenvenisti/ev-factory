import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

interface HeroProps {
  headline: string;
  subheadline: string;
  primaryCTA?: { label: string; href: string };
  secondaryCTA?: { label: string; href: string };
  phone?: string;
}

export default function Hero({
  headline,
  subheadline,
  primaryCTA,
  secondaryCTA,
  phone,
}: HeroProps) {
  const defaultCtaLabel = siteConfig.ctaLabel || "Get a Free Estimate";

  return (
    <section
      aria-label="Page hero"
      className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white py-20 md:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-balance">
          {headline}
        </h1>
        <p className="text-xl md:text-2xl text-primary-100 max-w-3xl mx-auto mb-10">
          {subheadline}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          {primaryCTA && (
            <Link
              href={primaryCTA.href}
              className="inline-flex items-center justify-center px-8 py-4 bg-cta text-cta-text font-bold rounded-lg hover:bg-cta-hover transition-colors text-lg shadow-lg"
            >
              {primaryCTA.label}
            </Link>
          )}
          {secondaryCTA && (
            <Link
              href={secondaryCTA.href}
              className="inline-flex items-center justify-center px-8 py-4 border-2 border-white text-white font-bold rounded-lg hover:bg-white/10 transition-colors text-lg"
            >
              {secondaryCTA.label}
            </Link>
          )}
          {!primaryCTA && !secondaryCTA && phone && (
            <>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center px-8 py-4 bg-cta text-cta-text font-bold rounded-lg hover:bg-cta-hover transition-colors text-lg shadow-lg"
              >
                {defaultCtaLabel}
              </Link>
              <a
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center justify-center px-8 py-4 border-2 border-white text-white font-bold rounded-lg hover:bg-white/10 transition-colors text-lg"
              >
                Call {phone}
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
