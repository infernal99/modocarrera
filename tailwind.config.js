import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './App.tsx', './index.tsx', './components/**/*.{ts,tsx}', './services/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#6C5CE7',
          light: '#8B7CF6',
          dark: '#4C3FBF',
        },
        gold: {
          DEFAULT: '#F5B942',
          light: '#FBD98A',
          dark: '#C8922E',
        },
        pitch: {
          DEFAULT: '#1B7A3D',
          light: '#2F9A52',
          dark: '#0F4D26',
        },
      },
      boxShadow: {
        glow: '0 0 24px -6px rgba(108, 92, 231, 0.55)',
        'glow-gold': '0 0 20px -4px rgba(245, 185, 66, 0.55)',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
