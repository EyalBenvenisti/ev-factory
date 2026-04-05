import { siteConfig } from "@/lib/siteConfig";

export default function LocalSEOBlock() {
  const area = siteConfig.service_area;
  const business = siteConfig.business;

  return (
    <section aria-labelledby="service-area-heading" className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="service-area-heading" className="text-3xl font-bold text-center text-gray-900 mb-4">
          Serving {area.primary_city} & {area.region_name}
        </h2>
        <p className="text-lg text-gray-600 text-center max-w-3xl mx-auto mb-10">
          {area.local_details}
        </p>

        <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 overflow-hidden">
          <h3 className="text-xl font-bold text-gray-900 mb-4 pt-6 text-center">
            Our Location
          </h3>
          <div className="w-full aspect-[16/9] rounded-lg overflow-hidden relative border-2 border-gray-200">
            <iframe
              title={`${business.name} in ${area.primary_city} on Google Maps`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(area.primary_city + ', ' + business.address.state)}&z=13&output=embed`}
              width="100%"
              height="100%"
              style={{ border: 0, pointerEvents: "none" }}
              allowFullScreen={false}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Local business details for SEO */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-2">Address</h4>
            <p className="text-gray-600 text-sm">{business.address.full}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-2">Hours</h4>
            <p className="text-gray-600 text-sm">{business.hours.regular}</p>
            <p className="text-primary-600 text-sm font-medium mt-1">{business.hours.emergency}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-2">Contact</h4>
            <a
              href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
              className="text-primary-600 font-semibold"
            >
              {business.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
