import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#060913",
        foreground: "#f8fafc",
        card: {
          DEFAULT: "rgba(16, 27, 56, 0.65)",
          elevated: "rgba(22, 36, 71, 0.85)",
          border: "rgba(56, 189, 248, 0.12)",
          borderHover: "rgba(56, 189, 248, 0.35)",
        },
        brand: {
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
          950: "#0b1329",
        },
        accent: {
          cyan: "#38bdf8",
          teal: "#14b8a6",
          amber: "#f59e0b",
          rose: "#f43f5e",
          emerald: "#10b981",
        },
      },
      fontFamily: {
        sans: ["Outfit", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      boxShadow: {
        glow: "0 0 35px -5px rgba(37, 99, 235, 0.3)",
        glowCyan: "0 0 35px -5px rgba(56, 189, 248, 0.3)",
        glass: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "hero-pattern": "radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.15) 0%, transparent 60%)",
      },
    },
  },
  plugins: [],
};

export default config;
