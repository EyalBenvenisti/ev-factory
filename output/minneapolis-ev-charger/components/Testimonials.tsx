import { Testimonial } from "@/lib/siteConfig";

interface TestimonialsProps {
  testimonials: Testimonial[];
}

const SOURCE_COLORS: Record<string, string> = {
  "Google Maps": "bg-blue-50 text-blue-700 border-blue-200",
  Google: "bg-blue-50 text-blue-700 border-blue-200",
  Yelp: "bg-red-50 text-red-700 border-red-200",
  BBB: "bg-sky-50 text-sky-700 border-sky-200",
  Facebook: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Nextdoor: "bg-green-50 text-green-700 border-green-200",
  Angi: "bg-orange-50 text-orange-700 border-orange-200",
  HomeAdvisor: "bg-orange-50 text-orange-700 border-orange-200",
};

export default function Testimonials({ testimonials }: TestimonialsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {testimonials.map((testimonial, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl shadow-sm border border-gray-100 p-8"
        >
          {/* Star rating + source */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-1" role="img" aria-label={`${testimonial.rating} out of 5 stars`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <svg
                  key={i}
                  className={`w-5 h-5 ${
                    i < testimonial.rating ? "text-accent-500" : "text-gray-200"
                  }`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            {testimonial.source && (
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                  SOURCE_COLORS[testimonial.source] || "bg-gray-50 text-gray-600 border-gray-200"
                }`}
              >
                {testimonial.source}
              </span>
            )}
          </div>

          {/* Text */}
          <blockquote className="text-gray-700 mb-4 italic">
            &ldquo;{testimonial.text}&rdquo;
          </blockquote>

          {/* Attribution */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold text-sm">
              {testimonial.name.charAt(0)}
            </div>
            <div>
              <div className="font-semibold text-gray-900">{testimonial.name}</div>
              <div className="text-sm text-gray-500">{testimonial.location}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
