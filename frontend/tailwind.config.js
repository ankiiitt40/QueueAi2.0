/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0a0a0a",
        surface: "#111111",
        primary: {
          DEFAULT: "#1D9BF0", // Twitter Blue
          hover: "#1a8cd8",
        },
        secondary: "#71767b",
        accent: "#f91880", // Pink for viral moments
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
