/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        boxdark: "#24303F",
        "boxdark-2": "#1A222C",
        bodydark: "#AEB7C0",
        bodydark1: "#DEE4EE",
        bodydark2: "#8A99AF",
        strokedark: "#2E3A47",
        "form-strokedark": "#3d4d60",
        whiten: "#F1F5F9",
        sidebar: "#1C2434",
        "sidebar-hover": "#313D4A",
        primary: "#3C50E0",
        "primary-dark": "#4E60F7",
      },
    },
  },
  plugins: [],
};
