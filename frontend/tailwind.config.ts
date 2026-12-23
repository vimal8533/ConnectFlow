import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        /* Unified semantic tokens (backed by CSS vars in src/styles/tokens.css) */
        surface: {
          DEFAULT: 'var(--color-surface)',
          lowest: 'var(--color-surface-container-lowest)',
          low: 'var(--color-surface-container-low)',
          container: 'var(--color-surface-container)',
          high: 'var(--color-surface-container-high)',
        },
        'on-surface': {
          DEFAULT: 'var(--color-on-surface)',
          variant: 'var(--color-on-surface-variant)',
        },
        primary: {
          DEFAULT: 'var(--color-primary)',
          container: 'var(--color-primary-container)',
        },
        'on-primary': {
          DEFAULT: 'var(--color-on-primary)',
          container: 'var(--color-on-primary-container)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          container: 'var(--color-secondary-container)',
        },
        'on-secondary-container': 'var(--color-on-secondary-container)',
        'tertiary-container': 'var(--color-tertiary-container)',
        'on-tertiary-container': 'var(--color-on-tertiary-container)',
        outline: {
          DEFAULT: 'var(--color-outline)',
          variant: 'var(--color-outline-variant)',
        },
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        error: {
          DEFAULT: 'var(--color-error)',
          container: 'var(--color-error-container)',
        },
        'on-error-container': 'var(--color-on-error-container)',

        /* Explicit Stitch Dark palette aliases (for exact parity) */
        dark: {
          surface: '#020D1F',
          'surface-container-lowest': '#061224',
          'surface-container-low': '#0B1A30',
          'surface-container': '#10223C',
          'surface-container-high': '#172E4F',
          'on-surface': '#E6EEFF',
          'on-surface-variant': '#9EB0D1',
          primary: '#C3C0FF',
          'primary-container': '#4338CA',
          'on-primary': '#1E1B4B',
          'on-primary-container': '#E0E7FF',
          secondary: '#E879F9',
          'secondary-container': '#4A1D6E',
          'on-secondary-container': '#F5D0FE',
          'tertiary-container': '#0C4A6E',
          'on-tertiary-container': '#BAE6FD',
          outline: '#4B5E80',
          'outline-variant': '#1E3354',
          success: '#34D399',
          warning: '#FBBF24',
        },

        /* Explicit Stitch Light palette aliases (for exact parity) */
        light: {
          surface: '#F5F7FF',
          'surface-container-lowest': '#FFFFFF',
          'surface-container-low': '#EEF2FF',
          'surface-container': '#E5EAFF',
          'on-surface': '#0F172A',
          'on-surface-variant': '#475569',
          primary: '#2A14B4',
          'primary-container': '#E0E7FF',
          'on-primary': '#FFFFFF',
          'on-primary-container': '#1E1B4B',
          secondary: '#712AE2',
          'secondary-container': '#F3E8FF',
          'on-secondary-container': '#4C1D95',
          'tertiary-container': '#E0F2FE',
          'on-tertiary-container': '#075985',
          outline: '#94A3B8',
          'outline-variant': '#CBD5E1',
          success: '#059669',
          error: '#DC2626',
          'error-container': '#FEE2E2',
          'on-error-container': '#7F1D1D',
        },
      },
      animation: {
        'shimmer-sweep': 'shimmerSweep 3.2s ease-in-out infinite',
        'twinkle-star': 'twinkleStar 3.6s ease-in-out infinite',
        'skeleton-pulse': 'skeletonPulse 1.6s ease-in-out infinite',
      },
      keyframes: {
        shimmerSweep: {
          '0%': { transform: 'translateX(-140%) skewX(-18deg)' },
          '100%': { transform: 'translateX(240%) skewX(-18deg)' },
        },
        twinkleStar: {
          '0%, 100%': { opacity: '0.4', transform: 'scale(0.82) rotate(0deg)' },
          '50%': { opacity: '1', transform: 'scale(1.18) rotate(14deg)' },
        },
        skeletonPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
