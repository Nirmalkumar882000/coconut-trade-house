/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          primary: '#176B45',
          secondary: '#2FA66A',
          light: '#EAF5ED',
          bg: '#F5F8F5',
          text: '#1E293B',
          muted: '#64748B',
        },
      },
    },
  },
  plugins: [],
};
