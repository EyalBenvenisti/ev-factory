import Link from "next/link";
import { ServiceConfig } from "@/lib/siteConfig";

interface ServiceCarouselProps {
  services: ServiceConfig[];
}

/**
 * Mobile: horizontal snap-scroll carousel for services (same pattern as BeforeAfterGallery).
 * Desktop: hidden — falls through to the standard grid.
 */
export default function ServiceCarousel({ services }: ServiceCarouselProps) {
  if (services.length === 0) return null;

  return (
    <div className="md:hidden -mx-4 px-4">
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-hide pr-[15vw]">
        {services.map((service) => (
          <Link
            key={service.slug}
            href={`/services/${service.slug}`}
            className="group flex-shrink-0 w-[75vw] snap-start bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:border-primary-200 transition-all"
          >
            {service.featured && (
              <span className="inline-block bg-accent-100 text-accent-800 text-xs font-semibold px-3 py-1 rounded-full mb-3">
                Featured
              </span>
            )}
            <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
              {service.name}
            </h3>
            <p className="text-sm text-gray-600 mb-3 line-clamp-3">{service.short_description}</p>
            <span className="inline-flex items-center text-primary-600 font-semibold text-sm">
              Learn More
              <svg
                className="w-4 h-4 ml-1"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </span>
          </Link>
        ))}
      </div>
      <p className="text-center text-xs text-gray-400 mt-1">Swipe for more →</p>
    </div>
  );
}
