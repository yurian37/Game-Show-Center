/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        gsc: {
          canvas: 'var(--gsc-bg-canvas)',
          surface: 'var(--gsc-bg-surface)',
          elevated: 'var(--gsc-bg-elevated)',
          inset: 'var(--gsc-bg-inset)',
          'border-subtle': 'var(--gsc-border-subtle)',
          'border-strong': 'var(--gsc-border-strong)',
          'text-primary': 'var(--gsc-text-primary)',
          'text-secondary': 'var(--gsc-text-secondary)',
          'text-muted': 'var(--gsc-text-muted)',
          accent: 'var(--gsc-accent-solid)',
          'accent-hover': 'var(--gsc-accent-hover)',
          'accent-text': 'var(--gsc-accent-text)',
          gold: 'var(--gsc-gold-solid)',
          'gold-text': 'var(--gsc-gold-text)',
          success: 'var(--gsc-success-solid)',
          'success-text': 'var(--gsc-success-text)',
          danger: 'var(--gsc-danger-solid)',
          'danger-text': 'var(--gsc-danger-text)',
        },
      },
      transitionTimingFunction: {
        'gsc-out': 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
    },
  },
  plugins: [],
};
