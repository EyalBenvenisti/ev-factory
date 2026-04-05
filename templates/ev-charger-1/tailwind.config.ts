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
        // Semantic CTA colors — overridden per-site via generate_tailwind_config
        cta: "var(--color-cta, #22c55e)",
        "cta-hover": "var(--color-cta-hover, #16a34a)",
        "cta-text": "var(--color-cta-text, #052e16)",
        primary: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
          950: "#172554",
        },
        accent: {
          50: "#fefce8",
          100: "#fef9c3",
          200: "#fef08a",
          300: "#fde047",
          400: "#facc15",
          500: "#eab308",
          600: "#ca8a04",
          700: "#a16207",
          800: "#854d0e",
          900: "#713f12",
        },
        cta: {
          DEFAULT: "#a16207",
          text: "#FFFFFF",
          hover: "#ca8a04",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        // Hero: deep navy radial with electric blue glow
        "hero-gradient": "radial-gradient(ellipse 120% 80% at 60% 40%, #1e40af 0%, #1e3a8a 40%, #172554 100%)",
        // Section alternating: ultra-soft blue-green radial to white
        "section-tint": "radial-gradient(ellipse 140% 100% at 50% 0%, #eff6ff 0%, #f0fdf4 40%, #ffffff 100%)",
        // CTA block: diagonal navy to deep blue-green
        "cta-gradient": "linear-gradient(135deg, #172554 0%, #1e3a8a 50%, #064e3b 100%)",
        // Page-level soft ambient background
        "page-ambient": "radial-gradient(ellipse 80% 60% at 20% 10%, #eff6ff 0%, #f0fdf4 30%, #f7fee7 60%, #ffffff 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
