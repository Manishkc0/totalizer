import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#102A43", teal: "#087E8B", mint: "#E9F7F3", canvas: "#F5F8FA" }, boxShadow: { soft: "0 8px 28px rgba(16,42,67,.06)" } } },
  plugins: []
};
export default config;
