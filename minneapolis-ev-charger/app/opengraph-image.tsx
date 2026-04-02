import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/siteConfig";
import { HeroCardOG, BrandCardOG, OG_SIZE, OG_CONTENT_TYPE, readLocalImage } from "@/lib/og-image-utils";

export const alt = `${siteConfig.business.name} — Serving ${siteConfig.service_area.primary_city} & ${siteConfig.service_area.region_name}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OGImage() {
  // Use the first home gallery image (or first service feature image) as the B/A photo
  const homeGallery = siteConfig.pages.home.gallery_images || [];
  const imagePath = homeGallery[0]?.src
    || siteConfig.services[0]?.images?.gallery?.[0]?.src
    || undefined;

  // Read local image as data-URI for next/og rendering
  const imageData = imagePath ? await readLocalImage(imagePath) : undefined;

  if (imageData) {
    return new ImageResponse(
      (
        <HeroCardOG
          title={siteConfig.business.name}
          subtitle={`Serving ${siteConfig.service_area.primary_city} & ${siteConfig.service_area.region_name}`}
          imageSrc={imageData}
        />
      ),
      { ...size }
    );
  }

  return new ImageResponse(
    (
      <BrandCardOG
        title={siteConfig.business.name}
        subtitle={`Serving ${siteConfig.service_area.primary_city} & ${siteConfig.service_area.region_name}`}
      />
    ),
    { ...size }
  );
}
