/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        'agri-primary': '#1B5E20',
        'agri-dark': '#0F3D19',
        'agri-secondary': '#2E7D32',
        'agri-bg': '#F6F8F7',
        'agri-surface': '#F1F5F2',
        'agri-card': '#FFFFFF',
        'agri-text': '#0F172A',
        'agri-muted': '#475569',
        'agri-border': '#E2E8F0',
        'agri-warning': '#D97706',
        'agri-error': '#DC2626',
        'agri-info': '#0284C7',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 10px 25px -5px rgba(15, 23, 42, 0.06), 0 4px 10px -6px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
}
