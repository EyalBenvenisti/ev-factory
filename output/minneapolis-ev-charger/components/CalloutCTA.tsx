import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

interface CalloutCTAProps {
  headline: string;
  body: string;
  phone: string;
  ctaLabel?: string;
}

export default function CalloutCTA({ headline, body, phone, ctaLabel }: CalloutCTAProps) {
  const label = ctaLabel || siteConfig.ctaLabel || "Request a Free Estimate";

  return (
    <section aria-label="Call to action" className="border-y border-slate-200 bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-7 lg:px-10">
        <div className="lg:flex lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">{headline}</h2>
            <p className="text-base leading-7 text-slate-600">{body}</p>
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
            <Link
              href="/contact"
              className="btn-primary"
            >
              {label}
            </Link>
            <a
              href={`tel:${phone.replace(/[^\d+]/g, "")}`}
              className="btn-ghost gap-2"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true">
                <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
              </svg>
              {phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
