/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F4F5FF',
          100: '#E9EBFF',
          200: '#D4D7FE',
          300: '#B0B6FD',
          400: '#858DF9',
          500: '#5B5FEF',
          600: '#494CE0',
          700: '#3D3EC4',
          800: '#33359E',
          900: '#2E317D',
        },
        surface: {
          canvas: '#F6F7FB',
          card: '#FFFFFF',
          muted: '#F1F3F9',
          border: '#E5E7F2',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(91, 95, 239, 0.05)',
        card: '0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02)',
        elevated: '0 10px 30px -10px rgba(30, 41, 59, 0.14), 0 4px 10px -4px rgba(91, 95, 239, 0.08)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1rem',
      },
    },
  },
  plugins: [],
};
