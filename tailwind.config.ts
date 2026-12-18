import type { Config } from "tailwindcss";

// Design tokens live in app/globals.css as CSS variables; Tailwind just names them.
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "var(--ink)",
        surface: "var(--surface)",
        rule: "var(--rule)",
        text: "var(--text)",
        muted: "var(--muted)",
        link: "var(--link)",
        ok: "var(--ok)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      maxWidth: {
        page: "72rem",
        prose: "38rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
