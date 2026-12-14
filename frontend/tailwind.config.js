/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        emerald: {
          50: '#F1F7F3',
          100: '#DCECE2',
          200: '#B8D9C5',
          300: '#84BD9D',
          400: '#4F9972',
          500: '#2E7752',
          600: '#1F5C3E',
          700: '#17462F',
          800: '#103322',
          900: '#0B2517',
          950: '#071A10',
        },
        gold: {
          100: '#FCF5DC',
          200: '#F7E7B2',
          300: '#F0D57E',
          400: '#E5C158',
          500: '#D4AF37',
          600: '#B58923',
          700: '#8C6513',
          800: '#694A0D',
        },
        parchment: {
          50: '#FCF9F2',
          100: '#F6EFE0',
          200: '#EADEC6',
          300: '#D7C39F',
          400: '#BEA070',
        },
        spice: {
          500: '#B8291E',
          600: '#991F16',
          700: '#78150E',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 50px -15px rgba(7, 26, 16, 0.16)',
        gold: '0 10px 30px -8px rgba(212, 175, 55, 0.35)',
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease-out both',
        'slow-float': 'slowFloat 6s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slowFloat: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
};
