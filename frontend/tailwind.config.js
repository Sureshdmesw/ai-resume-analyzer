/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "Helvetica Neue", "system-ui", "sans-serif"] },
      colors: {
        exec:      "#0B0B0B",
        graphite:  "#121212",
        panel:     "#151515",
        titanium:  "#2B2B2B",
        silver:    "#C0C0C0",
        platinum:  "#E5E5E5",
        steelblue: "#6E7B8B",
        tx1:       "#FFFFFF",
        tx2:       "#C0C0C0",
        tx3:       "#6E7B8B",
      },
      borderRadius: { card: "12px", btn: "8px", input: "8px" },
      spacing: { 18: "72px" },
    },
  },
  plugins: [],
};
