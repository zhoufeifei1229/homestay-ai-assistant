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
        ivory: "#FAF7F2",
        sand: "#F7F2EA",
        stoneLine: "#E7DED3",
        charcoal: "#1F2933",
        muted: "#6B625A",
        terracotta: "#C76D4E",
        coral: "#D9825B",
      },
      boxShadow: {
        soft: "0 18px 60px rgba(31, 41, 51, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
