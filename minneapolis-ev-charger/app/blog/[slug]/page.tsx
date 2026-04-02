import { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { generatePageMetadata } from "@/lib/seo";
import { generateArticleSchema, generateBreadcrumbSchema } from "@/lib/schema";
import CalloutCTA from "@/components/CalloutCTA";
import Breadcrumbs from "@/components/Breadcrumbs";
import Schema from "@/components/Schema";

/** Lightweight markdown → HTML: bold, italic, line breaks, links */
function renderBody(text: string) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-primary-600 underline hover:text-primary-700">$1</a>')
    .replace(/\n/g, "<br />");
  return { __html: html };
}

interface BlogPageProps {
  params: { slug: string };
}

export function generateStaticParams() {
  return siteConfig.blog.posts.map((post) => ({
    slug: post.slug,
  }));
}

export function generateMetadata({ params }: BlogPageProps): Metadata {
  const post = siteConfig.blog.posts.find((p) => p.slug === params.slug);
  if (!post) return {};
  return generatePageMetadata(post.seo);
}

export default function BlogPostPage({ params }: BlogPageProps) {
  const post = siteConfig.blog.posts.find((p) => p.slug === params.slug);
  if (!post) notFound();

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Blog", href: "/blog" },
    { label: post.title, href: `/blog/${post.slug}` },
  ];

  const breadcrumbSchema = breadcrumbItems.map((item) => ({
    name: item.label,
    url: item.href,
  }));

  return (
    <>
      <Schema data={generateArticleSchema(post)} />
      <Schema data={generateBreadcrumbSchema(breadcrumbSchema)} />

      <Breadcrumbs items={breadcrumbItems} />

      {/* Hero Banner */}
      <div className="bg-primary-900 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight mb-4">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="text-lg text-primary-100 max-w-2xl mb-4">{post.excerpt}</p>
          )}
          <time
            dateTime={post.date}
            className="text-sm text-primary-200"
          >
            {new Date(post.date).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </time>
        </div>
      </div>

      {/* Cover Image */}
      {post.coverImage && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="relative w-full aspect-[16/7] rounded-xl overflow-hidden shadow-md">
            <Image
              src={post.coverImage.src}
              alt={post.coverImage.alt}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 768px) 100vw, 896px"
            />
          </div>
        </div>
      )}

      {/* Article Content */}
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {post.sections.map((section, idx) => (
          <div key={idx} className="mb-10">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              {section.heading}
            </h2>
            <div
              className="prose prose-lg max-w-none text-gray-700"
              dangerouslySetInnerHTML={renderBody(section.body ?? "")}
            />
            {section.image && (
              <div className="relative w-full aspect-[16/9] rounded-lg overflow-hidden shadow-sm mt-6">
                <Image
                  src={section.image.src}
                  alt={section.image.alt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 896px"
                />
              </div>
            )}
          </div>
        ))}
      </article>

      {/* Related Posts */}
      {siteConfig.blog.posts.length > 1 && (
        <div className="bg-gray-50 py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-8">
              Related Articles
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {siteConfig.blog.posts
                .filter((p) => p.slug !== params.slug)
                .slice(0, 3)
                .map((relatedPost) => (
                  <Link
                    key={relatedPost.slug}
                    href={`/blog/${relatedPost.slug}`}
                    className="group bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <div className="p-6">
                      <h3 className="text-lg font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                        {relatedPost.title}
                      </h3>
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                        {relatedPost.excerpt}
                      </p>
                    </div>
                  </Link>
                ))}
            </div>
          </div>
        </div>
      )}

      <CalloutCTA
        headline="Need Professional Help?"
        body={`Contact ${siteConfig.business.name} for expert service in ${siteConfig.service_area.primary_city} and ${siteConfig.service_area.region_name}.`}
        phone={siteConfig.business.phone}
      />
    </>
  );
}
