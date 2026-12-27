import typography from "@tailwindcss/typography";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        gov: {
          primary: "#123D6A",
          primaryHover: "#0e3156",
          secondary: "#2FB8C7",
          secondaryHover: "#259da9",
          bg: "#FFFFFF",
          surface: "#F5F7FA",
          textPrimary: "#1F2937",
          textSecondary: "#6B7280",
          border: "#E5E7EB",
          success: "#3FAF7A",
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        gov: "0 10px 40px rgba(0,0,0,0.05)",
        govSubtle: "0 4px 20px rgba(0,0,0,0.03)",
      },
      borderRadius: {
        govCard: "18px",
        govBtn: "16px",
      },
    },
  },
  plugins: [typography],
};
