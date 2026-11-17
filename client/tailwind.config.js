/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dark:    '#622B14',
        mid:     '#995F2F',
        sage:    '#978F66',
        cream:   '#E4D6A9',
        'cream-light': '#F5EED8',
        'cream-dark':  '#D4C48A',
        parchment: '#FEFCF5',
        'text-main':  '#2C1A0E',
        'text-soft':  '#6B4C30',
        'text-muted': '#9B836A',
        border:  '#D9C99A',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body:    ['"DM Sans"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 16px rgba(98,43,20,0.10)',
        lg:   '0 8px 40px rgba(98,43,20,0.16)',
      },
      borderRadius: {
        xl2: '1rem',
        xl3: '1.25rem',
      },
    },
  },
  plugins: [],
}
