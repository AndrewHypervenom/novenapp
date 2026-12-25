const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Los valores de cada tema (noche y alba) están en src/styles/globals.css
      colors: {
        sky: token('sky'),
        panel: token('panel'),
        ink: token('ink'),
        mist: token('mist'),
        gold: token('gold'),
        rubric: token('rubric'),
      },
      fontFamily: {
        missal: ['"Alegreya Variable"', 'Georgia', 'serif'],
        ui: ['"Alegreya Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
