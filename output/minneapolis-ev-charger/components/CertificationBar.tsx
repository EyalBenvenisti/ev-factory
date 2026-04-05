import { siteConfig } from "@/lib/siteConfig";

export default function CertificationBar() {
  const badges = siteConfig.certifications_bar;

  if (!badges || badges.length === 0) return null;

  return (
    <section
      aria-label="Industry certifications and affiliations"
      className="bg-gray-50 border-y border-gray-200 py-8"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-6 md:gap-8 lg:gap-10">
          {badges.map((badge, idx) => (
            <div
              key={idx}
              className="flex-shrink-0 grayscale hover:grayscale-0 opacity-70 hover:opacity-100 transition-all duration-300"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={badge.logo}
                alt={badge.alt}
                width={120}
                height={48}
                className="h-6 md:h-7 w-auto object-contain"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
