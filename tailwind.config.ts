import type { Config } from "tailwindcss";

/**
 * SlotShip design tokens — "Tactile Swiss Builder Directory".
 * Radii are capped at 6px on purpose: there is no rounded-xl / rounded-3xl in this system.
 */
const config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    borderRadius: {
      none: "0px",
      sm: "4px",
      DEFAULT: "4px",
      md: "6px",
      full: "9999px",
    },
    extend: {
      colors: {
        canvas: "#F6F5F0",
        surface: "#FFFFFF",
        line: "#E2E0D8",
        ink: "#141413",
        muted: "#63625C",
        signal: {
          DEFAULT: "#E84A27",
          dark: "#C63D1E",
          tint: "#FCEAE4",
        },
        go: {
          DEFAULT: "#15803D",
          tint: "#DCFCE7",
        },
        warn: {
          DEFAULT: "#B45309",
          tint: "#FBF0E1",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      letterSpacing: {
        display: "-0.03em",
        meta: "0.04em",
      },
      boxShadow: {
        hard: "2px 2px 0px 0px #141413",
        "hard-signal": "2px 2px 0px 0px #E84A27",
      },
      fontSize: {
        meta: ["0.6875rem", { lineHeight: "1rem" }],
      },
    },
  },
  plugins: [],
} satisfies Config;

export default config;
