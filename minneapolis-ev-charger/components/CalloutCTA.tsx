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
    <section
      aria-label="Call to action"
      className="bg-primary-900 text-white py-16"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">{headline}</h2>
        <p className="text-xl text-primary-200 mb-8">{body}</p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/contact"
            className="inline-flex items-center justify-center px-8 py-4 bg-cta text-cta-text font-bold rounded-lg hover:bg-cta-hover transition-colors text-lg shadow-lg"
          >
            {label}
          </Link>
          <a
            href={`tel:${phone.replace(/[^\d+]/g, "")}`}
            className="inline-flex items-center justify-center px-8 py-4 border-2 border-white text-white font-bold rounded-lg hover:bg-white/10 transition-colors text-lg"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
              />
            </svg>
            Call {phone}
          </a>
        </div>
      </div>
    </section>
  );
}
