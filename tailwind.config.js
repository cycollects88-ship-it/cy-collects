/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cy: {
          brand: "#7D78A3",
          soft: "#A29CBB",
          deep: "#5f5a86",
          // Mirrors CY_BRAND in src/tracking/brand.ts (used by the alive kit).
          ink: "#2C2A3A",
          surface: "#F7F6FB",
          muted: "#6B6880",
        },
      },
      fontFamily: {
        outfit: ["Outfit", "sans-serif"],
        syne: ["Syne", "sans-serif"],
      },
      // 44px minimum touch target (min-h-touch / min-w-touch) for the alive kit.
      minHeight: {
        touch: "44px",
      },
      minWidth: {
        touch: "44px",
      },
    },
  },
  plugins: [],
}
