/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'primary-olive': '#7B9268',
        'secondary-sage': '#9CB687',
        'soft-yellow': '#F2F098',
        cream: '#FBF9CA',
        'dark-olive': '#273124',
        'deep-forest': '#344332',
        'muted-text': '#68715F',
        'light-border': '#E3E5D7',
        'light-surface': '#F7F7EC',
      },
      fontFamily: {
        heading: ['Manrope', 'Inter', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(39, 49, 36, 0.06), 0 1px 2px -1px rgba(39, 49, 36, 0.04)',
        card: '0 4px 16px -2px rgba(39, 49, 36, 0.06)',
      },
    },
  },
  plugins: [],
};
