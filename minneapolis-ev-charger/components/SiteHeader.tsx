"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/siteConfig";

export default function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const pathname = usePathname();
  const nav = siteConfig.navigation;
  const business = siteConfig.business;

  // Filter out Contact from main nav (it's in the footer now)
  const mainLinks = nav.main.filter(
    (link) => link.href !== "/contact"
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setServicesDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close dropdown on Escape
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setServicesDropdownOpen(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
      // Measure header height when menu opens
      if (headerRef.current) {
        setHeaderHeight(headerRef.current.getBoundingClientRect().height);
      }
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  /** Check if a nav link is the current page */
  function isCurrent(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <header ref={headerRef} role="banner" className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
      {/* Top bar — emergency hours always visible, phone only on mobile */}
      <div className="bg-primary-900 text-white text-sm py-2">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <span>{business.hours.emergency}</span>
          <a
            href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
            className="font-semibold hover:text-accent-300 transition-colors lg:hidden inline-flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
            </svg>
            {business.phone}
          </a>
        </div>
      </div>

      {/* Main nav */}
      <nav aria-label="Main navigation" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="text-base lg:text-lg font-bold text-primary-900 hover:text-primary-700 transition-colors shrink-0 max-w-[200px] lg:max-w-[280px] leading-tight">
            {business.name}
          </Link>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-1">
            {mainLinks.map((link) => (
              <div key={link.href} className="relative">
                {link.hasDropdown ? (
                  <div
                    ref={dropdownRef}
                    className="relative"
                  >
                    <Link
                      href={link.href}
                      onClick={() => setServicesDropdownOpen((prev) => !prev)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setServicesDropdownOpen((prev) => !prev);
                        }
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setServicesDropdownOpen(true);
                        }
                      }}
                      className={`px-4 py-2 font-medium rounded-lg hover:bg-gray-50 transition-colors inline-flex items-center gap-1 ${
                        isCurrent(link.href)
                          ? "text-primary-600 font-semibold"
                          : "text-gray-700 hover:text-primary-600"
                      }`}
                      aria-current={isCurrent(link.href) ? "page" : undefined}
                      aria-expanded={servicesDropdownOpen}
                      aria-haspopup="true"
                    >
                      {link.label}
                      <svg className={`w-4 h-4 transition-transform ${servicesDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </Link>
                    {servicesDropdownOpen && (
                      <div className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-100 py-3 px-2 z-50 min-w-[480px]" role="menu">
                        <div className="grid grid-cols-2 gap-0.5">
                          {nav.services_dropdown.map((service) => (
                            <Link
                              key={service.href}
                              href={service.href}
                              role="menuitem"
                              className={`block px-3 py-2 rounded-lg text-sm transition-colors ${
                                isCurrent(service.href)
                                  ? "bg-primary-50 text-primary-600 font-medium"
                                  : "text-gray-700 hover:bg-primary-50 hover:text-primary-600"
                              }`}
                              aria-current={isCurrent(service.href) ? "page" : undefined}
                              onClick={() => setServicesDropdownOpen(false)}
                            >
                              {service.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    href={link.href}
                    className={`px-4 py-2 font-medium rounded-lg hover:bg-gray-50 transition-colors ${
                      isCurrent(link.href)
                        ? "text-primary-600 font-semibold"
                        : "text-gray-700 hover:text-primary-600"
                    }`}
                    aria-current={isCurrent(link.href) ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                )}
              </div>
            ))}

            {/* Desktop phone button */}
            <a
              href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
              className="ml-4 inline-flex items-center gap-2 px-5 py-2.5 bg-cta text-cta-text font-semibold rounded-lg hover:bg-cta-hover transition-colors text-sm shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
              </svg>
              {business.phone}
            </a>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-gray-700 hover:bg-gray-100"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-gray-100 fixed inset-x-0 bottom-0 bg-white z-50 overflow-y-auto overscroll-contain" style={{ top: headerHeight ? `${headerHeight}px` : '108px' }}>
            <div className="py-4 space-y-1">
              {mainLinks.map((link) => (
                <div key={link.href}>
                  {link.hasDropdown ? (
                    <>
                      <button
                        onClick={() => setMobileServicesOpen((prev) => !prev)}
                        className={`flex items-center justify-between w-full px-4 py-3 rounded-lg font-medium ${
                          isCurrent(link.href)
                            ? "bg-primary-50 text-primary-600 font-semibold"
                            : "text-gray-700 hover:bg-primary-50 hover:text-primary-600"
                        }`}
                        aria-expanded={mobileServicesOpen}
                      >
                        {link.label}
                        <svg className={`w-5 h-5 transition-transform ${mobileServicesOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      </button>
                      {mobileServicesOpen && (
                        <div className="ml-4 border-l-2 border-primary-100 pl-2 space-y-1 pb-2">
                          <Link
                            href={link.href}
                            className={`block px-4 py-2 rounded-lg text-sm ${
                              isCurrent(link.href)
                                ? "bg-primary-50 text-primary-600 font-medium"
                                : "text-gray-600 hover:bg-primary-50 hover:text-primary-600"
                            }`}
                            aria-current={isCurrent(link.href) ? "page" : undefined}
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            All Services
                          </Link>
                          {nav.services_dropdown.map((service) => (
                            <Link
                              key={service.href}
                              href={service.href}
                              className={`block px-4 py-2 rounded-lg text-sm ${
                                isCurrent(service.href)
                                  ? "bg-primary-50 text-primary-600 font-medium"
                                  : "text-gray-600 hover:bg-primary-50 hover:text-primary-600"
                              }`}
                              aria-current={isCurrent(service.href) ? "page" : undefined}
                              onClick={() => setMobileMenuOpen(false)}
                            >
                              {service.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <Link
                      href={link.href}
                      className={`block px-4 py-3 rounded-lg font-medium ${
                        isCurrent(link.href)
                          ? "bg-primary-50 text-primary-600 font-semibold"
                          : "text-gray-700 hover:bg-primary-50 hover:text-primary-600"
                      }`}
                      aria-current={isCurrent(link.href) ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  )}
                </div>
              ))}
            </div>
            <div className="px-4 pb-6">
              <a
                href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
                className="block w-full text-center px-5 py-3 bg-cta text-cta-text font-semibold rounded-lg hover:bg-cta-hover transition-colors"
              >
                Call {business.phone}
              </a>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
