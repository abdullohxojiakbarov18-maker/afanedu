/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'Roboto', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        m3: {
          primary: '#4F9CF9',
          primaryHover: '#3B82F6',
          primaryContainer: '#172A4D',
          onPrimaryContainer: '#93C5FD',
          surface: '#111827',
          surfaceVariant: '#0B1120',
          surfaceContainer: '#1E293B',
          border: '#334155',
          borderLight: '#1E293B',
          text: '#F1F5F9',
          textSecondary: '#94A3B8',
          textMuted: '#64748B',
          success: '#34D399',
          successContainer: '#064E3B',
          warning: '#FBBF24',
          warningContainer: '#451A03',
          danger: '#F87171',
          dangerContainer: '#450A0A',
          purple: '#C084FC',
          purpleContainer: '#2E1065',
        },
      },
      boxShadow: {
        'm3-1': '0 1px 3px 0 rgba(0, 0, 0, 0.35), 0 1px 2px -1px rgba(0, 0, 0, 0.25)',
        'm3-2': '0 8px 24px -4px rgba(0, 0, 0, 0.45), 0 2px 6px -1px rgba(0, 0, 0, 0.30)',
        'm3-3': '0 18px 40px -8px rgba(15, 23, 42, 0.65), 0 0 0 1px rgba(79, 156, 249, 0.14)',
      },
    },
  },
  plugins: [],
};
