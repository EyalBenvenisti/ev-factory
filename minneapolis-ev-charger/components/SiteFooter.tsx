import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

export default function SiteFooter() {
  const business = siteConfig.business;
  const footer = siteConfig.navigation.footer;
  const currentYear = new Date().getFullYear();

  const servicesMid = Math.ceil(footer.services.length / 2);
  const servicesCol1 = footer.services.slice(0, servicesMid);
  const servicesCol2 = footer.services.slice(servicesMid);

  return (
    <footer aria-label="Site footer" className="border-t border-cyan-300/20 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-14 text-slate-100">
      <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-7 lg:px-10 space-y-12">

        <div className="grid gap-8 rounded-3xl border border-cyan-300/15 bg-white/[0.03] p-6 shadow-sm backdrop-blur md:grid-cols-[1.6fr_1fr_1fr_1fr] md:p-8">

          {/* Business info */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white">{business.name}</h2>
            <p className="text-sm leading-6 text-slate-300">{business.slogan || "EV charger installation specialists serving residential, commercial, and fleet charging projects."}</p>
            <div className="space-y-1 text-sm text-slate-300">
              <p>
                <a href={`tel:${business.phone.replace(/[^+\d]/g, "")}`} className="transition-colors hover:text-cyan-200">{business.phone}</a>
                {" · "}
                <a href={`mailto:${business.email}`} className="transition-colors hover:text-cyan-200">{business.email}</a>
              </p>
              <p>{business.address.full}</p>
            </div>
            <div className="rounded-xl border border-cyan-300/15 bg-slate-950/50 p-3 text-xs text-slate-300">
              <p className="font-semibold uppercase tracking-[0.16em] text-cyan-200">Hours</p>
              <p className="mt-1">{business.hours.regular}</p>
              <p className="text-cyan-300/80 font-medium">{business.hours.emergency}</p>
            </div>
          </div>

          {/* Services col 1 */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Services</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-300">
              {servicesCol1.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="rounded px-0.5 transition hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services col 2 */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200 invisible">More</h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-300">
              {servicesCol2.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="rounded px-0.5 transition hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company + Resources */}
          <div className="space-y-6">
            {footer.company.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Company</h3>
                <ul className="mt-4 space-y-2 text-sm text-slate-300">
                  {footer.company.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="rounded px-0.5 transition hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {footer.resources.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Resources</h3>
                <ul className="mt-4 space-y-2 text-sm text-slate-300">
                  {footer.resources.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="rounded px-0.5 transition hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <a href="/sitemap.xml" className="rounded px-0.5 transition hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                      Sitemap
                    </a>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Legal bar */}
        <div className="border-t border-cyan-300/15 pt-6 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p>© {currentYear} {business.name}. All rights reserved.</p>
            {footer.legal.length > 0 && (
              <div className="flex gap-4">
                {footer.legal.map((link) => (
                  <Link key={link.href} href={link.href} className="underline decoration-cyan-300/40 underline-offset-4 transition hover:text-cyan-200">
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
