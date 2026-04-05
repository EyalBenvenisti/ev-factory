import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/siteConfig";
import { HeroCardOG, BrandCardOG, OG_SIZE, OG_CONTENT_TYPE, readLocalImage } from "@/lib/og-image-utils";

export function generateStaticParams() {
  return siteConfig.services.map((service) => ({
    slug: service.slug,
  }));
}

export const alt = "Service preview";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OGImage({ params }: { params: { slug: string } }) {
  const service = siteConfig.services.find((s) => s.slug === params.slug);
  if (!service) {
    return new ImageResponse(
      (<BrandCardOG title={siteConfig.business.name} subtitle="Service" />),
      { ...size }
    );
  }

  // Pick the best available image: feature → first gallery
  const imagePath =
    service.images?.feature
    || service.images?.gallery?.[0]?.src
    || undefined;

  const subtitle = `${siteConfig.service_area.primary_city} & ${siteConfig.service_area.region_name}`;

  // Read local image as data-URI for next/og rendering
  const imageData = imagePath ? await readLocalImage(imagePath) : undefined;

  if (imageData) {
    return new ImageResponse(
      (<HeroCardOG title={service.name} subtitle={subtitle} imageSrc={imageData} />),
      { ...size }
    );
  }

  return new ImageResponse(
    (<BrandCardOG title={service.name} subtitle={subtitle} pageLabel="Services" />),
    { ...size }
  );
}
