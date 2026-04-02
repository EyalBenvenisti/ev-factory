"use client";

import { useState, useEffect } from "react";

interface StickyMobileCTAProps {
  phone: string;
}

export default function StickyMobileCTA({ phone }: StickyMobileCTAProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 200);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden">
      <div className="bg-white shadow-2xl border-t-2 border-emerald-500">
        <div className="p-3">
          <a
            href={`tel:${phone.replace(/[^\d+]/g, "")}`}
            className="w-full bg-emerald-600 text-white px-4 py-3 rounded-lg font-bold text-center hover:bg-emerald-700 transition flex items-center justify-center gap-2"
            aria-label={`Call ${phone}`}
          >
            <svg
              className="w-5 h-5"
              fill="currentColor"
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
            </svg>
            {phone}
          </a>
        </div>
      </div>
    </div>
  );
}
