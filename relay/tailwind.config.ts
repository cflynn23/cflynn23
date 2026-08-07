import type { Config } from "tailwindcss";

const config: Config = {
  // Tailwind scans these files for class names so it only ships the CSS you use.
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
