/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#060a12',
        surface: '#0d1424',
      },
    },
  },
  plugins: [],
};
