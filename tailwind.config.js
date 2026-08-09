/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Brand accent — Movyza's signature electric violet
        brand: {
          50: '#f3f0ff',
          100: '#e9e3ff',
          200: '#d5c9ff',
          300: '#b7a1ff',
          400: '#9470ff',
          500: '#7c4dff',
          600: '#6a30f5',
          700: '#5a22d6',
          800: '#4a1cac',
          900: '#3d1a89',
        },
        // Deep, subtly violet-tinted surface palette for the dark theme
        surface: {
          950: '#0a0912',
          900: '#0f0d1a',
          800: '#161327',
          700: '#201b38',
          600: '#2c2548',
          500: '#3d3563',
          400: '#564d80',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(0,0,0,0.7)',
        glow: '0 0 40px -8px rgba(124,77,255,0.5)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out',
        'fade-up': 'fade-up 0.5s ease-out',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};
