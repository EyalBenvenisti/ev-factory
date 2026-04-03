import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

interface HeroProps {
  headline: string;
  subheadline: string;
  primaryCTA?: { label: string; href: string };
  secondaryCTA?: { label: string; href: string };
  phone?: string;
}

const CHECK = (
  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white" style={{ background: "var(--color-cta)" }}>
    <svg viewBox="0 0 12 10" fill="none" className="h-3 w-3" aria-hidden="true">
      <path d="M1 5l3 3 7-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

export default function Hero({ headline, subheadline, primaryCTA, secondaryCTA, phone }: HeroProps) {
  const defaultCtaLabel = siteConfig.ctaLabel || "Get a Free Estimate";
  const indicators = siteConfig.trust_indicators.slice(0, 4);

  const primaryHref = primaryCTA?.href ?? "/contact";
  const primaryLabel = primaryCTA?.label ?? defaultCtaLabel;
  const callPhone = phone ?? siteConfig.business.phone;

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
