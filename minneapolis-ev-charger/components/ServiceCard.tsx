import Link from "next/link";
import { ServiceConfig } from "@/lib/siteConfig";

interface ServiceCardProps {
  service: ServiceConfig;
}

export default function ServiceCard({ service }: ServiceCardProps) {
  return (
    <Link
      href={`/services/${service.slug}`}
      className="group block bg-white rounded-xl shadow-sm border border-gray-100 p-8 hover:shadow-md hover:border-primary-200 transition-all"
    >
      {service.featured && (
        <span className="inline-block bg-accent-100 text-accent-800 text-xs font-semibold px-3 py-1 rounded-full mb-4">
          Featured
        </span>
      )}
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
    </Link>
  );
}
