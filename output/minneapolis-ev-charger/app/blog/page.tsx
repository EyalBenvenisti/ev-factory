import { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { generatePageMetadata } from "@/lib/seo";
import { generateBreadcrumbSchema } from "@/lib/schema";
import Hero from "@/components/Hero";
import Breadcrumbs from "@/components/Breadcrumbs";
import CalloutCTA from "@/components/CalloutCTA";
import Schema from "@/components/Schema";

export const metadata: Metadata = generatePageMetadata({
  title: `Blog | ${siteConfig.business.name}`,
  description: `Expert tips, guides, and industry insights from ${siteConfig.business.name} in ${siteConfig.service_area.primary_city} and ${siteConfig.service_area.region_name}.`,
  keywords: ["blog", "tips", "guides", siteConfig.service_area.primary_city],
});

export default function BlogIndexPage() {
  const posts = siteConfig.blog.posts;

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
  ];

  return (
    <>
      <Schema
        data={generateBreadcrumbSchema(
          breadcrumbItems.map((item) => ({ name: item.label, url: item.href }))
        )}
      />

      <Breadcrumbs items={breadcrumbItems} />

      <Hero
        headline="Our Blog"
        subheadline={`Expert tips, guides, and insights from ${siteConfig.business.name}`}
        phone={siteConfig.business.phone}
      />

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {posts.length === 0 ? (
            <p className="text-center text-gray-500 text-lg">
              Check back soon for articles and tips from our team.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {posts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-primary-200 transition-all"
                >
                  <div className="p-8">
                    <time
                      dateTime={post.date}
                      className="text-sm text-gray-500"
                    >
                      {new Date(post.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </time>
                    <h2 className="text-xl font-bold text-gray-900 mt-2 mb-3 group-hover:text-primary-600 transition-colors">
                      {post.title}
                    </h2>
                    <p className="text-gray-600 line-clamp-3">{post.excerpt}</p>
                    <span className="inline-flex items-center text-primary-600 font-semibold text-sm mt-4 group-hover:gap-2 transition-all">
                      Read More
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
              ))}
            </div>
          )}
        </div>
      </section>

      <CalloutCTA
        headline="Need Professional Help?"
        body={`Contact ${siteConfig.business.name} for expert service in ${siteConfig.service_area.primary_city} and ${siteConfig.service_area.region_name}.`}
        phone={siteConfig.business.phone}
      />
    </>
  );
}
