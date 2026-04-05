import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/lib/siteConfig";
import HeroContactForm from "@/components/HeroContactForm";

interface HeroProps {
  headline: string;
  subheadline: string;
  image?: { src: string; alt: string };
  primaryCTA?: { label: string; href: string };
  secondaryCTA?: { label: string; href: string };
  phone?: string;
  /** Short pricing/cost signal shown as a pill below the subheadline */
  priceBadge?: string;
  /** 4 page-specific bullet points shown below the subheadline (replaces generic trust indicators) */
  bullets?: string[];
}

const CHECK = (
  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white" style={{ background: "var(--color-cta)" }}>
    <svg viewBox="0 0 12 10" fill="none" className="h-3 w-3" aria-hidden="true">
      <path d="M1 5l3 3 7-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

export default function Hero({ headline, subheadline, image, primaryCTA, secondaryCTA, phone, priceBadge, bullets }: HeroProps) {
  const defaultCtaLabel = siteConfig.ctaLabel || "Get a Free Estimate";
  const indicators = siteConfig.trust_indicators.slice(0, 4);

  const primaryHref = primaryCTA?.href ?? "/contact";
  const primaryLabel = primaryCTA?.label ?? defaultCtaLabel;
  const callPhone = phone ?? siteConfig.business.phone;

  /* ── Full-bleed image hero ── */
  if (image) {
    return (
      <section aria-label="Page hero" className="relative overflow-hidden min-h-[560px] md:min-h-[660px] flex items-center">
        {/* Background image */}
        <Image
          src={image.src}
          alt={image.alt}
          fill
          priority
          className="absolute inset-0 object-cover object-center"
          sizes="100vw"
        />
        {/* Gradient scrim — dark on left fading to transparent on right */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/20" />

        {/* Content layout — three-col on lg: 1/2 content | 1/4 space | 1/4 form */}
        <div className="relative z-10 w-full px-5 sm:px-10 lg:px-16 py-14 md:py-20">
          <div className="mx-auto max-w-[1400px] grid gap-10 lg:grid-cols-[2fr_1fr_1fr] lg:items-center">

            {/* Left: headline + CTAs (2/4) */}
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight text-balance mb-5">
                {headline}
              </h1>
              <p className="text-lg text-white mb-4 max-w-xl leading-relaxed">
                {subheadline}
              </p>

              {/* 5-star rating */}
              <div className="flex items-center gap-2 mb-5">
                <div className="flex" role="img" aria-label="5 out of 5 stars">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} viewBox="0 0 20 20" fill="#f59e0b" className="h-5 w-5" aria-hidden="true">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span className="text-sm font-semibold text-white">5.0</span>
                <span className="text-sm text-slate-300">&mdash; 200+ verified reviews</span>
              </div>

              {priceBadge && (
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/70 bg-emerald-900/80 px-4 py-1.5 backdrop-blur-sm">
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm font-semibold text-white">{priceBadge}</span>
                </div>
              )}

              {/* Page-specific bullets (or fallback to trust indicators) */}
              <ul className="mb-8 space-y-2">
                {(bullets ?? indicators.map(ind => `${ind.value}${ind.label ? ` — ${ind.label}` : ""}`)).map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    {CHECK}
                    <span className="text-sm font-semibold text-white">{b}</span>
                  </li>
                ))}
              </ul>

              {/* Phone CTA */}
              <div className="flex flex-col gap-3 sm:flex-row mb-5">
                <a
                  href={`tel:${callPhone.replace(/[^\d+]/g, "")}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-white px-6 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true">
                    <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
                  </svg>
                  {callPhone}
                </a>
              </div>
            </div>

            {/* Middle: empty spacer (1/4) */}
            <div className="hidden lg:block" aria-hidden="true" />

            {/* Right: inline hero contact form (1/4) */}
            <div>
              <HeroContactForm />
            </div>

          </div>
        </div>
      </section>
    );
  }

  /* ── No-image fallback (card layout) ── */
  return (
    <section
      aria-label="Page hero"
      className="relative overflow-hidden py-10 sm:py-20"
      style={{ background: "radial-gradient(circle at top, rgba(16,185,129,0.11), transparent 40%), linear-gradient(180deg,#f0fdf4 0%,#ffffff 100%)" }}
    >
      <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-7 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">

          {/* Left: text */}
          <div className="space-y-8">
            <div className="space-y-5">
              <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl text-balance">
                {headline}
              </h1>
              {indicators.length > 0 && (
                <ul className="mt-4 grid gap-2.5 text-sm sm:grid-cols-2">
                  {indicators.map((ind, i) => (
                    <li key={i} className="flex items-start gap-3">
                      {CHECK}
                      <span className="text-sm font-semibold text-slate-900">{ind.value}{ind.label ? ` — ${ind.label}` : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="max-w-2xl text-lg leading-8 text-slate-600">{subheadline}</p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={primaryHref}
                className="btn-primary"
              >
                {primaryLabel}
              </Link>
              {secondaryCTA ? (
                <Link
                  href={secondaryCTA.href}
                  className="btn-ghost"
                >
                  {secondaryCTA.label}
                </Link>
              ) : (
                <a
                  href={`tel:${callPhone.replace(/[^\d+]/g, "")}`}
                  className="btn-ghost gap-2"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true">
                    <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
                  </svg>
                  {callPhone}
                </a>
              )}
            </div>
          </div>

          {/* Right: CTA card */}
          <div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-gradient-to-br from-emerald-50 to-slate-50 px-6 py-8 sm:px-8">
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">Get started today</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Ready for a free estimate?</p>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Licensed, insured, and permit-managed EV charger installations. We handle everything from panel assessment to final inspection.
                </p>
                <ul className="mt-5 space-y-2">
                  {["Same-week scheduling available", "Transparent written quote", "Permit-managed — start to finish"].map((pt) => (
                    <li key={pt} className="flex items-center gap-2.5 text-sm text-slate-700">
                      {CHECK}
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
                <p className="text-sm font-semibold text-slate-900">Request a site assessment</p>
                <Link
                  href="/contact"
                  className="btn-primary shrink-0 gap-2 px-4 py-2 text-sm"
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4 shrink-0">
                    <path d="M8 2.75v2.5M16 2.75v2.5M3.75 9.25h16.5M5.75 5.25h12.5A1.5 1.5 0 0 1 19.75 6.75v11.5a1.5 1.5 0 0 1-1.5 1.5H5.75a1.5 1.5 0 0 1-1.5-1.5V6.75a1.5 1.5 0 0 1 1.5-1.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Schedule Now →
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
