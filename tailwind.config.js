/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#bcccdc',
          300: '#9fb3c8',
          400: '#829ab1',
          500: '#627d98',
          600: '#486581',
          700: '#334e68',
          800: '#243b53',
          900: '#102a43', // Main navy
        },
        teal: {
          50: '#f0fcf9',
          100: '#c6f7e9',
          200: '#8effdf',
          300: '#4efadd',
          400: '#00e0c7',
          500: '#00c7b1',
          600: '#009e8e', // Main teal
          700: '#007a6e',
          800: '#005a52',
          900: '#003e39',
        }
      },
      fontFamily: {
        sans: ['Prompt', 'Inter', 'sans-serif'], // Popular Thai font
      }
    },
  },
  plugins: [],
}
