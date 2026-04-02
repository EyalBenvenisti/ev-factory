"use client";

import { siteConfig } from "@/lib/siteConfig";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
      <h1 className="text-4xl font-bold text-gray-900 mb-4">
        Something went wrong
      </h1>
      <p className="text-gray-600 mb-8 text-center max-w-md">
        We apologize for the inconvenience. Please try again or contact us
        directly.
      </p>
      <div className="flex gap-4">
        <button
          onClick={reset}
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold"
        >
          Try Again
        </button>
        <a
          href={`tel:${siteConfig.business.phone.replace(/[^\d+]/g, "")}`}
          className="px-6 py-3 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50 transition-colors font-semibold"
        >
          Call Us
        </a>
      </div>
    </div>
  );
}
