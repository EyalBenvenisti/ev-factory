import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

export default function SiteFooter() {
  const business = siteConfig.business;
  const footer = siteConfig.navigation.footer;
  const currentYear = new Date().getFullYear();

  // Split services into two columns
  const servicesMid = Math.ceil(footer.services.length / 2);
  const servicesCol1 = footer.services.slice(0, servicesMid);
  const servicesCol2 = footer.services.slice(servicesMid);

  return (
    <footer role="contentinfo" className="bg-gray-900 text-gray-300">
      {/* Slogan banner */}
      {business.slogan && (
        <div className="bg-primary-900 text-white py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <p className="text-2xl md:text-3xl font-bold italic tracking-wide text-accent-400">
              &ldquo;{business.slogan}&rdquo;
            </p>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">
          {/* Business info + Contact */}
          <div className="lg:col-span-2">
            <h2 className="text-white text-xl font-bold mb-4">{business.name}</h2>
            <div className="space-y-3 text-sm">
              <p>{business.address.full}</p>
              <p>
                <a
                  href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
                  className="text-accent-400 hover:text-accent-300 font-semibold"
                >
                  {business.phone}
                </a>
              </p>
              <p>
                <a
                  href={`mailto:${business.email}`}
                  className="hover:text-white transition-colors"
                >
                  {business.email}
                </a>
              </p>
              <p className="text-gray-400">{business.hours.regular}</p>
              <p className="text-accent-400 font-medium">{business.hours.emergency}</p>
              <div className="pt-3">
                <Link
                  href="/contact"
                  className="inline-flex items-center px-5 py-2.5 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 transition-colors text-sm"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>

          {/* Services Column 1 */}
          <div>
            <h3 className="text-white font-semibold mb-4">Services</h3>
            <ul className="space-y-2">
              {servicesCol1.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services Column 2 */}
          {servicesCol2.length > 0 && (
            <div>
              <h3 className="text-white font-semibold mb-4 lg:invisible">More</h3>
              <ul className="space-y-2">
                {servicesCol2.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Company */}
          {footer.company.length > 0 && (
            <div>
              <h3 className="text-white font-semibold mb-4">Company</h3>
              <ul className="space-y-2">
                {footer.company.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Resources + Legal (combined column) */}
          <div>
            {footer.resources.length > 0 && (
              <>
                <h3 className="text-white font-semibold mb-4">Resources</h3>
                <ul className="space-y-2 mb-6">
                  {footer.resources.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm hover:text-white transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {footer.legal.length > 0 && (
              <>
                <h3 className="text-white font-semibold mb-4">Legal</h3>
                <ul className="space-y-2">
                  {footer.legal.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm hover:text-white transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <a href="/sitemap.xml" className="text-sm hover:text-white transition-colors">
                      Sitemap
                    </a>
                  </li>
                </ul>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-gray-400">
              © {currentYear} {business.name}. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
