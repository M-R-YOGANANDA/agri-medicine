/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'agri-primary': '#2E7D32',
        'agri-dark': '#1B4332',
        'agri-secondary': '#52A66B',
        'agri-bg': '#EAF5E8',
        'agri-surface': '#F3F9F1',
        'agri-card': '#FFFFFF',
        'agri-text': '#24352A',
        'agri-muted': '#66756B',
        'agri-border': '#D7E5D5',
        'agri-warning': '#F4B942',
        'agri-error': '#C62828',
        'agri-info': '#2878B5',
      },
    },
  },
  plugins: [],
}

