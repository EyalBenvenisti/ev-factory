interface InlineCTAProps {
  phone: string;
  text?: string;
  ctaLabel?: string;
}

/**
 * Compact inline CTA — inserted between content sections to capture
 * mid-page intent without being overly salesy.
 */
export default function InlineCTA({ phone, text, ctaLabel }: InlineCTAProps) {
  const phoneDigits = phone.replace(/[^\d+]/g, "");

  return (
    <div className="border-y border-slate-200 bg-emerald-50 py-8">
      <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-7 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-slate-700 text-lg font-medium text-center sm:text-left">
          {text || "Need help now? Our team is standing by."}
        </p>
        <a
          href={`tel:${phoneDigits}`}
          className="btn-primary gap-2 whitespace-nowrap"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
          </svg>
          {ctaLabel || `Call ${phone}`}
        </a>
      </div>
    </div>
  );
}
