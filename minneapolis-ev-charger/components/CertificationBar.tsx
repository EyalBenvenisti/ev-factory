import Image from "next/image";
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
        <p className="text-center text-sm font-semibold text-gray-500 uppercase tracking-wider mb-6">
          Licensed &amp; Certified — Trusted by Homeowners Across{" "}
          {siteConfig.service_area.region_name}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 lg:gap-10">
          {badges.map((badge, idx) => (
            <div
              key={idx}
              className="flex-shrink-0 grayscale hover:grayscale-0 opacity-80 hover:opacity-100 transition-all duration-300"
            >
              <Image
                src={badge.logo}
                alt={badge.alt}
                width={160}
                height={64}
                className="h-10 md:h-14 lg:h-16 w-auto object-contain"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
