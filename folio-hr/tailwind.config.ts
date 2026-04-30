import type { Config } from 'tailwindcss'
import { fontFamily } from 'tailwindcss/defaultTheme'

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      // ── HomeButton Brand Colors ─────────────────────────────────────────
      colors: {
        // ── HomeButton exact brand palette (from homebutton.tech CSS vars) ──
        brand: {
          // Primary scale (--color-primary-*)
          '100':          '#F1EEFA',
          '200':          '#DCD5F2',
          '300':          '#BFB2E6',
          '400':          '#9A84D6',
          '500':          '#6347AE',   // primary CTA
          '600':          '#543C96',   // hover
          '700':          '#443178',
          '800':          '#34265A',   // header bg
          '900':          '#241B3E',   // sidebar bg
          // Semantic aliases
          primary:        '#6347AE',
          'primary-hover':'#543C96',
          accent:         '#6D5ED7',   // gradient end
          white:          '#FFFFFF',
        },
        // App surfaces
        app: {
          bg:      '#F3F4F6',   // --color-bg-100
          card:    '#FFFFFF',
          header:  '#34265A',   // primary-800
          sidebar: '#241B3E',   // primary-900
        },
        // Text
        content: {
          primary:   '#1A1A1A',   // --color-text-primary
          secondary: '#3B414B',   // --color-text-secondary
          tertiary:  '#6B7280',   // --color-text-tertiary
          inverse:   '#FFFFFF',
        },
        // Borders
        'app-border': {
          DEFAULT: '#E5E7EB',   // --color-bg-200
          strong:  '#D1D5DB',   // --color-bg-300
        },
        // Status (from site)
        status: {
          success: '#22C55E',
          warning: '#F59E0B',
          danger:  '#EF4444',
          info:    '#6347AE',
        },
        // shadcn/ui compat
        border:     'hsl(var(--border))',
        input:      'hsl(var(--input))',
        ring:       'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT:    'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT:    'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT:    'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT:    'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT:    'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT:    'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT:    'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },

      // ── GuggenheimSans replaces all default fonts ───────────────────────
      fontFamily: {
        sans:    ['GuggenheimSans', ...fontFamily.sans],
        serif:   ['GuggenheimSans', ...fontFamily.serif],  // same family, bold weights
        mono:    ['GuggenheimSans', ...fontFamily.mono],   // use Black/ExtraBold for mono feel
        brand:   ['GuggenheimSans', 'sans-serif'],
      },

      // ── Radii ───────────────────────────────────────────────────────────
      borderRadius: {
        lg:     'var(--radius)',
        md:     'calc(var(--radius) - 2px)',
        sm:     'calc(var(--radius) - 4px)',
        card:   '0.75rem',
        button: '0.5rem',
        pill:   '9999px',
      },

      // ── Shadows ─────────────────────────────────────────────────────────
      boxShadow: {
        card:        '0 1px 3px 0 rgb(75 63 168 / 0.06), 0 1px 2px -1px rgb(75 63 168 / 0.06)',
        'card-hover':'0 4px 6px -1px rgb(75 63 168 / 0.1), 0 2px 4px -2px rgb(75 63 168 / 0.08)',
        purple:      '0 0 0 3px rgba(75,63,168,0.25)',
        violet:      '0 0 0 3px rgba(139,92,246,0.25)',
      },

      // ── Animations ──────────────────────────────────────────────────────
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to:   { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to:   { height: '0' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'pulse-purple': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(75,63,168,0.4)' },
          '50%':       { boxShadow: '0 0 0 8px rgba(75,63,168,0)' },
        },
      },
      animation: {
        'accordion-down':  'accordion-down 0.2s ease-out',
        'accordion-up':    'accordion-up 0.2s ease-out',
        'fade-in':         'fade-in 0.3s ease-out',
        shimmer:           'shimmer 1.5s infinite',
        'pulse-purple':    'pulse-purple 2s ease-in-out infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
