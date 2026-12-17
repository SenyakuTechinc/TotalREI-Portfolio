import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        field: "var(--field)",
        brand: "var(--accent)",
        offer: "var(--warning)",
        signal: "var(--signal)",
        danger: "var(--danger)",
        success: "var(--success)"
      },
      boxShadow: {
        panel: "var(--shadow-soft)",
        lift: "var(--shadow-lift)"
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)"
      }
    }
  },
  plugins: []
};

export default config;
