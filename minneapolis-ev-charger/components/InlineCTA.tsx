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
    <div className="bg-gradient-to-r from-primary-600 to-primary-700 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-white text-lg font-medium text-center sm:text-left">
          {text || "Need help now? Our team is standing by."}
        </p>
        <a
          href={`tel:${phoneDigits}`}
          className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary-700 font-bold rounded-lg hover:bg-gray-100 transition-colors whitespace-nowrap"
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
