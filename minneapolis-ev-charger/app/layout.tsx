import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/lib/siteConfig";
import { generateSiteMetadata } from "@/lib/seo";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import StickyMobileCTA from "@/components/StickyMobileCTA";
import Schema from "@/components/Schema";
import { generateLocalBusinessSchema, generateWebSiteSchema, generateOrganizationSchema } from "@/lib/schema";
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = generateSiteMetadata();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased min-h-screen flex flex-col pb-16 lg:pb-0 bg-white text-slate-900">
        {/* Skip link for ADA compliance */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <Schema data={generateLocalBusinessSchema()} />
        <Schema data={generateWebSiteSchema()} />
        <Schema data={generateOrganizationSchema()} />

        <SiteHeader />

        <main id="main-content" className="flex-1">
          {children}
        </main>

        <SiteFooter />
        <StickyMobileCTA phone={siteConfig.business.phone} />
      </body>
    </html>
  );
}
