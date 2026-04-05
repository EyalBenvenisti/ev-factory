"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/siteConfig";

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const desktopNavRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const nav = siteConfig.navigation;
  const business = siteConfig.business;

  const mainLinks = nav.main.filter((l) => l.href !== "/contact");

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (desktopNavRef.current && !desktopNavRef.current.contains(e.target as Node)) setServicesOpen(false);
    }
    function onEsc(e: KeyboardEvent) { if (e.key === "Escape") setServicesOpen(false); }
    if (servicesOpen) { document.addEventListener("mousedown", onOutside); document.addEventListener("keydown", onEsc); }
    return () => { document.removeEventListener("mousedown", onOutside); document.removeEventListener("keydown", onEsc); };
  }, [servicesOpen]);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) setMobileOpen(false);
    }
    if (mobileOpen) document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [mobileOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false); setServicesOpen(false); setMobileServicesOpen(false);
  }, [pathname]);

  function isCurrent(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-sm">
        <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-7 lg:px-10 flex h-16 items-center justify-between gap-4 sm:h-20">

          <Link href="/" className="shrink-0 text-base font-bold tracking-tight text-slate-900 hover:text-primary-700 transition-colors sm:text-lg max-w-[200px] lg:max-w-[300px] leading-tight">
            {business.name}
          </Link>

          <nav
            ref={desktopNavRef}
            aria-label="Main navigation"
            className="hidden items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50/90 px-4 py-2 lg:flex"
          >
            {mainLinks.map((link) =>
              link.hasDropdown ? (
                <div
                  key={link.href}
                  className="relative -my-2 py-2"
                  onMouseEnter={() => setServicesOpen(true)}
                  onMouseLeave={() => setServicesOpen(false)}
                >
                  <div className="inline-flex items-center gap-0.5">
                    <Link
                      href={link.href}
                      className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/60 ${
                        isCurrent(link.href) ? "bg-primary-100 font-semibold text-primary-900" : "text-slate-700 hover:bg-white hover:text-slate-900"
                      }`}
                    >
                      {link.label}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setServicesOpen((o) => !o)}
                      className="rounded-md p-1 text-slate-500 transition hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/60"
                      aria-label="Toggle services menu"
                      aria-expanded={servicesOpen}
                      aria-haspopup="true"
                    >
                      <svg className={`h-3.5 w-3.5 transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`} viewBox="0 0 12 8" fill="none" aria-hidden="true">
                        <path d="M1 1.5l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                  <div className={`absolute left-0 top-full z-50 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl transition duration-150 ${servicesOpen ? "visible opacity-100 pointer-events-auto" : "invisible opacity-0 pointer-events-none"}`}>
                    <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Services</p>
                    <div className="grid grid-cols-1 gap-0.5">
                      {nav.services_dropdown.map((s) => (
                        <Link
                          key={s.href}
                          href={s.href}
                          onClick={() => setServicesOpen(false)}
                          className={`block rounded-xl px-2.5 py-2 text-sm transition hover:bg-slate-50 hover:text-slate-900 ${isCurrent(s.href) ? "bg-primary-50 font-semibold text-primary-900" : "text-slate-700"}`}
                        >
                          {s.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/60 ${
                    isCurrent(link.href) ? "bg-primary-100 font-semibold text-primary-900" : "text-slate-700 hover:bg-white hover:text-slate-900"
                  }`}
                  aria-current={isCurrent(link.href) ? "page" : undefined}
                >
                  {link.label}
                </Link>
              )
            )}
          </nav>

          <div className="hidden items-center lg:flex">
            <a
              href={`tel:${business.phone.replace(/[^+\d]/g, "")}`}
              className="btn-primary gap-2 px-4 py-2.5 text-sm"
              aria-label={`Call ${business.phone}`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
              </svg>
              {business.phone}
            </a>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <a
              href={`tel:${business.phone.replace(/[^+\d]/g, "")}`}
              className="btn-primary h-10 gap-1.5 px-3 text-sm"
              aria-label={`Call ${business.phone}`}
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
              </svg>
              <span className="hidden sm:inline">Call</span>
            </a>
            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((o) => !o)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/60"
            >
              <span className="relative flex h-5 w-5 flex-col justify-between" aria-hidden="true">
                <span className={`block h-0.5 w-full rounded bg-slate-700 transition-all duration-300 ${mobileOpen ? "translate-y-[9px] rotate-45" : ""}`} />
                <span className={`block h-0.5 w-full rounded bg-slate-700 transition-all duration-300 ${mobileOpen ? "opacity-0" : ""}`} />
                <span className={`block h-0.5 w-full rounded bg-slate-700 transition-all duration-300 ${mobileOpen ? "-translate-y-[9px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && <div className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-sm lg:hidden" aria-hidden="true" />}

      <div
        ref={drawerRef}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-xs flex-col border-l border-slate-200 bg-white text-slate-900 shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${mobileOpen ? "translate-x-0" : "translate-x-full"}`}
        aria-hidden={!mobileOpen}
        {...(!mobileOpen ? { inert: "" as unknown as boolean } : {})}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 sm:h-20">
          <Link href="/" onClick={() => setMobileOpen(false)} className="text-base font-semibold tracking-tight text-slate-900">
            {business.name}
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
          >
            <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6">
          <div className="mb-1">
            <div className="flex items-center justify-between py-3">
              <Link href="/services" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-slate-900">Services</Link>
              <button
                type="button"
                onClick={() => setMobileServicesOpen((o) => !o)}
                className="rounded-md p-1 text-slate-500 transition hover:text-slate-800"
                aria-label="Toggle services submenu"
                aria-expanded={mobileServicesOpen}
              >
                <svg viewBox="0 0 16 16" fill="none" className={`h-4 w-4 transition-transform duration-200 ${mobileServicesOpen ? "rotate-180" : ""}`} aria-hidden="true">
                  <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            {mobileServicesOpen && (
              <div className="mb-2 space-y-0.5 rounded-xl border border-slate-200 bg-slate-50 p-2">
                {nav.services_dropdown.map((s) => (
                  <Link
                    key={s.href}
                    href={s.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm transition hover:bg-white hover:text-slate-900 ${isCurrent(s.href) ? "bg-primary-50 font-semibold text-primary-900" : "text-slate-700"}`}
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="divide-y divide-slate-200">
            {mainLinks.filter((l) => !l.hasDropdown).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block py-3 text-sm font-semibold text-slate-900 transition hover:text-primary-700"
                aria-current={isCurrent(link.href) ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-5">
          <a
            href={`tel:${business.phone.replace(/[^+\d]/g, "")}`}
            className="flex items-center gap-2 text-sm font-semibold text-slate-900"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true">
              <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
            </svg>
            {business.phone}
          </a>
        </div>
      </div>
    </>
  );
}
