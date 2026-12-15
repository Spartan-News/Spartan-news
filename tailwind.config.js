/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sparta: {
          green: '#004B23',
          dark: '#003318',
          gold: '#7EB6D9',
          light: '#007236',
        }
      }
    },
  },
  plugins: [],
}