import Link from "next/link";
import Image from "next/image";
import { ServiceConfig } from "@/lib/siteConfig";

interface ServiceCardProps {
  service: ServiceConfig;
}

export default function ServiceCard({ service }: ServiceCardProps) {
  const imgSrc = `/ev-images/svc-${service.slug}.webp`;

  return (
    <Link
      href={`/services/${service.slug}`}
      className="group block bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-primary-200 transition-all"
    >
      {/* Feature image */}
      <div className="relative h-44 overflow-hidden bg-gray-100">
        <Image
          src={imgSrc}
          alt={service.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        {service.featured && (
          <span className="absolute top-3 left-3 bg-accent-700 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow">
            Featured
          </span>
        )}
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary-600 transition-colors">
          {service.name}
        </h3>
        <p className="text-gray-600 mb-4">{service.short_description}</p>
        <span className="inline-flex items-center text-primary-600 font-semibold text-sm group-hover:gap-2 transition-all">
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
      </div>
    </Link>
  );
}
