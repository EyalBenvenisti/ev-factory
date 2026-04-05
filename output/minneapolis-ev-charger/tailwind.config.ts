import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cta: "#10b981",
        "cta-hover": "#059669",
        "cta-light": "#34d399",
        "cta-text": "#ffffff",
        primary: {
          "50": "#eff6ff",
          "100": "#dbeafe",
          "200": "#bfdbfe",
          "300": "#93c5fd",
          "400": "#60a5fa",
          "500": "#3b82f6",
          "600": "#2563eb",
          "700": "#1d4ed8",
          "800": "#1e40af",
          "900": "#1e3a8a",
          "950": "#172554",
        },
        accent: {
          "50": "#ecfdf5",
          "100": "#d1fae5",
          "200": "#a7f3d0",
          "300": "#6ee7b7",
          "400": "#34d399",
          "500": "#10b981",
          "600": "#059669",
          "700": "#047857",
          "800": "#065f46",
          "900": "#064e3b",
          "950": "#022c22",
        },
      },
      backgroundImage: {
        "hero-gradient": "radial-gradient(ellipse 120% 80% at 60% 40%, #1e40af 0%, #1e3a8a 40%, #172554 100%)",
        "section-tint": "radial-gradient(ellipse 140% 100% at 50% 0%, #eff6ff 0%, #ecfdf5 40%, #ffffff 100%)",
        "cta-gradient": "linear-gradient(135deg, #172554 0%, #1e3a8a 50%, #064e3b 100%)",
        "page-ambient": "radial-gradient(ellipse 80% 60% at 20% 10%, #eff6ff 0%, #ecfdf5 30%, #f7fee7 60%, #ffffff 100%)",
        "btn-primary-gradient": "linear-gradient(180deg, #34d399 0%, #10b981 45%, #059669 100%)",
        "btn-primary-hover-gradient": "linear-gradient(180deg, #10b981 0%, #059669 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
