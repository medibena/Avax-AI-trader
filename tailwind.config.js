/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        avax: {
          red: '#E84142',
          'red-dark': '#C73030',
          'red-light': '#FF6B6B',
          white: '#FFFFFF',
          // Light theme grays
          'gray-50': '#FAFAFA',
          'gray-100': '#F5F5F5',
          'gray-200': '#EEEEEE',
          'gray-300': '#E0E0E0',
          'gray-400': '#BDBDBD',
          'gray-500': '#9E9E9E',
          'gray-600': '#757575',
          'gray-700': '#616161',
          'gray-800': '#424242',
          'gray-900': '#212121',
        },
        // X/Twitter dark theme colors
        dark: {
          bg: '#000000',           // True black background
          card: '#16181C',         // Card/container background
          'card-hover': '#1D1F23', // Card hover state
          border: '#2F3336',       // Border color
          'border-light': '#3E4144', // Lighter border
          text: '#E7E9EA',         // Primary text
          'text-secondary': '#71767B', // Secondary text
          'text-muted': '#536471', // Muted text
          accent: '#E84142',       // Keep Avalanche red as accent
        }
      }
    },
  },
  plugins: [],
};
