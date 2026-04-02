import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/siteConfig";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  const letter = siteConfig.business.name.charAt(0).toUpperCase() || "S";
  const bgColor = siteConfig.brandColor || "#1d4ed8";

  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 20,
          background: bgColor,
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          borderRadius: "50%",
          fontWeight: 900,
          fontFamily: "Georgia, serif",
          letterSpacing: "-1px",
          textShadow: "0 1px 2px rgba(0,0,0,0.3)",
        }}
      >
        {letter}
      </div>
    ),
    { ...size }
  );
}
