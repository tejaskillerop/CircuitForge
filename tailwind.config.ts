import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Sora', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      colors: {
        accent: {
          orange: '#ff7a3d',
          coral: '#ff524f',
          amber: '#f59e0b',
          teal: '#14b8a6',
          danger: '#f87171',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
