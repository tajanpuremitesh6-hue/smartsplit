/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070E1C',
          900: '#0B1426',
          800: '#101E38',
          700: '#182A4D',
          600: '#243B67',
          500: '#355187',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 20, 38, 0.04), 0 4px 16px rgba(11, 20, 38, 0.04)',
        'card-hover': '0 4px 20px rgba(11, 20, 38, 0.08)',
        modal: '0 24px 64px -12px rgba(7, 14, 28, 0.35)',
      },
    },
  },
  plugins: [],
};
