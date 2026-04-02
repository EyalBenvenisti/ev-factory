/**
 * Shared OG image rendering utilities.
 *
 * Used by opengraph-image.tsx in root, services/[slug], blog/[slug], and [page].
 * Produces 1200×630 PNG thumbnails with brand colors and trust signals.
 */

import { siteConfig } from "@/lib/siteConfig";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

/**
 * Read a local public/ image and return a data-URI usable in next/og <img>.
 * Returns undefined if the file can't be read.
 */
export async function readLocalImage(publicPath: string): Promise<string | undefined> {
  try {
    const absPath = join(process.cwd(), "public", publicPath);
    const buf = await readFile(absPath);
    const ext = publicPath.split(".").pop()?.toLowerCase() || "jpeg";
    const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return undefined;
  }
}

/** Lighten a hex color by a percentage (0-1). */
function lightenHex(hex: string, amount: number): string {
  const c = hex.replace("#", "");
  const num = parseInt(c, 16);
  const r = Math.min(255, ((num >> 16) & 0xff) + Math.round(255 * amount));
  const g = Math.min(255, ((num >> 8) & 0xff) + Math.round(255 * amount));
  const b = Math.min(255, (num & 0xff) + Math.round(255 * amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/** Darken a hex color by a percentage (0-1). */
function darkenHex(hex: string, amount: number): string {
  const c = hex.replace("#", "");
  const num = parseInt(c, 16);
  const r = Math.max(0, ((num >> 16) & 0xff) - Math.round(255 * amount));
  const g = Math.max(0, ((num >> 8) & 0xff) - Math.round(255 * amount));
  const b = Math.max(0, (num & 0xff) - Math.round(255 * amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function getBrandGradient() {
  const brand = siteConfig.brandColor || "#1d4ed8";
  const dark = darkenHex(brand, 0.25);
  const light = lightenHex(brand, 0.15);
  return `linear-gradient(135deg, ${dark} 0%, ${brand} 50%, ${light} 100%)`;
}

function getYearsExperience(): number {
  const founded = siteConfig.business.founded_year || 2020;
  return new Date().getFullYear() - founded;
}

/**
 * "Hero Card" layout — for pages WITH a before/after image.
 * Photo on the left, business info + trust signals on the right.
 */
export function HeroCardOG({
  title,
  subtitle,
  imageSrc,
}: {
  title: string;
  subtitle: string;
  imageSrc?: string;
}) {
  const brand = siteConfig.brandColor || "#1d4ed8";
  const years = getYearsExperience();

  return (
    <div
      style={{
        background: getBrandGradient(),
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "0",
      }}
    >
      {/* Top brand bar */}
      <div
        style={{
          height: "8px",
          background: lightenHex(brand, 0.3),
          width: "100%",
          display: "flex",
        }}
      />

      {/* Main content area */}
      <div
        style={{
          display: "flex",
          flex: 1,
          padding: "40px 50px",
          alignItems: "center",
          gap: "40px",
        }}
      >
        {/* Left: Before/After image */}
        {imageSrc && (
          <div
            style={{
              width: "420px",
              height: "460px",
              borderRadius: "16px",
              overflow: "hidden",
              border: "4px solid rgba(255,255,255,0.3)",
              display: "flex",
              flexShrink: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt=""
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>
        )}

        {/* Right: Text content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            color: "white",
            gap: "16px",
          }}
        >
          {/* Business name */}
          <div
            style={{
              fontSize: imageSrc ? 42 : 54,
              fontWeight: "bold",
              lineHeight: 1.15,
              display: "flex",
              flexWrap: "wrap",
            }}
          >
            {title}
          </div>

          {/* Subtitle / service description */}
          <div
            style={{
              fontSize: 24,
              opacity: 0.9,
              lineHeight: 1.3,
              display: "flex",
              flexWrap: "wrap",
            }}
          >
            {subtitle}
          </div>

          {/* Divider */}
          <div
            style={{
              height: "3px",
              width: "80px",
              background: "rgba(255,255,255,0.5)",
              borderRadius: "2px",
              display: "flex",
            }}
          />

          {/* Trust signals row */}
          <div
            style={{
              display: "flex",
              gap: "24px",
              fontSize: 20,
              opacity: 0.95,
              flexWrap: "wrap",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              ⭐ {years}+ Years
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              🛡️ Licensed & Insured
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              ⏰ 24/7 Emergency
            </span>
          </div>

          {/* Phone pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(255,255,255,0.2)",
              padding: "10px 24px",
              borderRadius: "10px",
              fontSize: 22,
            }}
          >
            📞 {siteConfig.business.phone}
          </div>
        </div>
      </div>

      {/* Bottom brand bar */}
      <div
        style={{
          height: "8px",
          background: lightenHex(brand, 0.3),
          width: "100%",
          display: "flex",
        }}
      />
    </div>
  );
}

/**
 * "Brand Card" layout — for pages WITHOUT a before/after image.
 * Full-width gradient with centered text and trust signals.
 */
export function BrandCardOG({
  title,
  subtitle,
  pageLabel,
}: {
  title: string;
  subtitle: string;
  pageLabel?: string;
}) {
  const brand = siteConfig.brandColor || "#1d4ed8";
  const years = getYearsExperience();

  return (
    <div
      style={{
        background: getBrandGradient(),
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        padding: "60px 80px",
        textAlign: "center",
        position: "relative",
      }}
    >
      {/* Top accent bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "8px",
          background: lightenHex(brand, 0.3),
          display: "flex",
        }}
      />

      {/* Optional page label */}
      {pageLabel && (
        <div
          style={{
            fontSize: 18,
            textTransform: "uppercase",
            letterSpacing: "3px",
            opacity: 0.7,
            marginBottom: "16px",
            display: "flex",
          }}
        >
          {pageLabel}
        </div>
      )}

      {/* Business name */}
      <div
        style={{
          fontSize: 52,
          fontWeight: "bold",
          lineHeight: 1.15,
          marginBottom: "16px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {title}
      </div>

      {/* Subtitle */}
      <div
        style={{
          fontSize: 26,
          opacity: 0.9,
          marginBottom: "24px",
          lineHeight: 1.3,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {subtitle}
      </div>

      {/* Divider */}
      <div
        style={{
          height: "3px",
          width: "80px",
          background: "rgba(255,255,255,0.5)",
          borderRadius: "2px",
          marginBottom: "24px",
          display: "flex",
        }}
      />

      {/* Trust signals */}
      <div
        style={{
          display: "flex",
          gap: "28px",
          fontSize: 20,
          opacity: 0.95,
          marginBottom: "20px",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          ⭐ {years}+ Years
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          🛡️ Licensed & Insured
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          ⏰ 24/7 Emergency
        </span>
      </div>

      {/* Phone pill */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "rgba(255,255,255,0.2)",
          padding: "12px 30px",
          borderRadius: "10px",
          fontSize: 22,
        }}
      >
        📞 {siteConfig.business.phone}
      </div>

      {/* Bottom accent bar */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "8px",
          background: lightenHex(brand, 0.3),
          display: "flex",
        }}
      />
    </div>
  );
}
