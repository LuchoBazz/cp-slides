/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  // ponytail: matches Docusaurus's data-theme="dark" instead of class="dark"
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: { extend: {} },
  plugins: [],
  corePlugins: { preflight: false }, // Infima already provides base styles
};
