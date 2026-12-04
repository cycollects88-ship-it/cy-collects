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
        },
      },
      fontFamily: {
        outfit: ["Outfit", "sans-serif"],
        syne: ["Syne", "sans-serif"],
      },
    },
  },
  plugins: [],
}
