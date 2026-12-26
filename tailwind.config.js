/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2f7fb',
          100: '#e3edf6',
          700: '#1e4f7a',
          800: '#1e3a5f',
          900: '#162d47'
        }
      }
    },
  },
  plugins: [],
};
