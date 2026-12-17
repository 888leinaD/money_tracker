// Colour values live in src/theme/theme.ts and arrive here as CSS variables.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: Object.fromEntries(
        ['bg', 'surface', 'raised', 'line', 'content', 'muted', 'accent', 'on-accent', 'positive', 'negative'].map(
          (name) => [name, token(name)]
        )
      ),
      fontFamily: {
        regular: 'Inter_400Regular',
        medium: 'Inter_500Medium',
        semi: 'Inter_600SemiBold',
        strong: 'Inter_700Bold',
      },
    },
  },
};
