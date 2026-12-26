import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        annectit: { ink: '#111827', canvas: '#F8FAFC', gold: '#B8924A' },
      },
    },
  },
  plugins: [],
};
export default config;
