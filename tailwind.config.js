/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,vue}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        yard: {
          bg: "#0A1628",
          accent: "#00E5FF",
          import: "#2196F3",
          export: "#F44336",
          transit: "#FFC107",
          empty: "#9E9E9E",
        },
      },
      fontFamily: {
        display: ["Rajdhani", "sans-serif"],
        body: ["Noto Sans SC", "sans-serif"],
        mono: ["Rajdhani", "monospace"],
      },
    },
  },
  plugins: [],
};
