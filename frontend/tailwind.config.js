/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        mist: '#EBEFF6',
        ink: '#0D1530',
        iris: { DEFAULT: '#3B2FD6', dark: '#2A20A8', soft: '#E3E0FB' },
        stub: '#FFD23F',
        coral: '#E8344E',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
