/** @type {import('tailwindcss').Config} */
export default {
  // Scan application files so Tailwind emits only the classes used by the UI.
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {} },
  plugins: [],
}

