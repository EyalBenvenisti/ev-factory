import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/siteConfig";
import { BrandCardOG, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og-image-utils";

export function generateStaticParams() {
  return siteConfig.blog.posts.map((post) => ({
    slug: post.slug,
  }));
}

export const alt = "Blog post preview";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OGImage({ params }: { params: { slug: string } }) {
  const post = siteConfig.blog.posts.find((p) => p.slug === params.slug);

  return new ImageResponse(
    (
      <BrandCardOG
        title={post?.title || siteConfig.business.name}
        subtitle={post ? `By ${siteConfig.business.name}` : "Blog"}
        pageLabel="Blog"
      />
    ),
    { ...size }
  );
}
