/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,tsx}',
  ],
  // Safelist ensures dynamic classes from constants.ts / getCategoryChipClasses
  // are ALWAYS included even if the JIT scanner misses them at build time.
  safelist: [
    // Category backgrounds
    { pattern: /^bg-(rose|sage|amber|pink|violet|blue|orange|warm|stone|red|green|yellow)-(50|100|200|300|400|500)$/ },
    // Category text
    { pattern: /^text-(rose|sage|amber|pink|violet|blue|orange|warm|stone|red|green|yellow)-(500|600|700|800|900)$/ },
    // Category borders
    { pattern: /^border-(rose|sage|amber|pink|violet|blue|orange|warm|stone|red|green|yellow)-(100|200|300)$/ },
    // Gold (custom color)
    { pattern: /^(bg|text|border)-gold-(50|100|200|300|400|500|600|700|800|900)$/ },
    // Urgency / status utils
    'bg-red-50', 'text-red-700', 'border-red-200',
    'bg-amber-50', 'text-amber-700', 'border-amber-200',
    'bg-sage-50', 'text-sage-700', 'border-sage-200',
    'bg-warm-100', 'text-warm-600', 'border-warm-200',
    // Gradient from/to
    { pattern: /^(from|to|via)-(rose|sage|amber|violet|warm|stone|gold)-(50|100|200|300|400|500|600|700)$/ },
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        serif: ['DM Serif Display', 'Georgia', 'serif'],
      },
      colors: {
        rose: {
          50:  '#fdf2ef',
          100: '#f9ddd5',
          200: '#f3baaa',
          300: '#e8907a',
          400: '#d96b51',
          500: '#c9624a',
          600: '#a84a35',
          700: '#8b3e2a',
          800: '#6b2e1f',
          900: '#4a1f14',
        },
        sage: {
          50:  '#f0f7f1',
          100: '#d9ecdc',
          200: '#b3d9b8',
          300: '#84bd8c',
          400: '#5fa068',
          500: '#6b8f71',
          600: '#4a6b50',
          700: '#385239',
          800: '#273a29',
          900: '#18241a',
        },
        warm: {
          50:  '#fdf8f4',
          100: '#f5ede6',
          200: '#ede0d8',
          300: '#d4b8a8',
          400: '#b89485',
          500: '#9e7a6b',
          600: '#7a5c4f',
          700: '#5e4239',
          800: '#3d2b25',
          900: '#2d1f17',
        },
        gold: {
          50:  '#fdf8ec',
          100: '#faeeda',
          200: '#f5d9a0',
          300: '#efc060',
          400: '#e5a030',
          500: '#c4924a',
          600: '#a07030',
          700: '#7a5220',
          800: '#543816',
          900: '#30200c',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'warm-sm': '0 1px 4px rgba(45,31,23,0.06)',
        'warm':    '0 4px 16px rgba(45,31,23,0.08)',
        'warm-lg': '0 8px 32px rgba(45,31,23,0.12)',
        'rose':    '0 8px 24px rgba(201,98,74,0.25)',
      },
      animation: {
        'fade-up':    'fadeUp 0.4s ease forwards',
        'fade-in':    'fadeIn 0.3s ease forwards',
        'slide-in':   'slideIn 0.3s ease forwards',
        'count-up':   'countUp 0.8s ease forwards',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeUp:     { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        fadeIn:     { '0%': { opacity: '0' },                                '100%': { opacity: '1' } },
        slideIn:    { '0%': { opacity: '0', transform: 'translateX(-8px)' }, '100%': { opacity: '1', transform: 'translateX(0)' } },
        pulseSoft:  { '0%,100%': { opacity: '1' },                           '50%':  { opacity: '0.6' } },
      },
    },
  },
  plugins: [],
}
