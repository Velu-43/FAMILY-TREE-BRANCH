import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#ecfdf5",
          100: "#d1fae5",
          500: "#10b981",
          600: "#059669",
          700: "#047857",
          800: "#065f46",
          900: "#064e3b",
          950: "#022c22",
        },
        heritage: {
          50: "#fffbeb",
          100: "#fef3c7",
          500: "#d97706",
          600: "#b45309",
        },
        roots: {
          forest: "#183B2D",
          moss: "#263B30",
          cream: "#F7F0E3",
          limestone: "#EAE3D3",
          gold: "#C9A45C",
          "gold-soft": "#DFC48A",
          sage: "#A4A88B",
          ink: "#292D29",
        },
      },
      fontFamily: {
        serif: [
          "Georgia",
          "Iowan Old Style",
          "Palatino Linotype",
          "Book Antiqua",
          "Times New Roman",
          "serif",
        ],
        sans: ["Inter", "Noto Sans Tamil", "Nirmala UI", "Segoe UI", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
