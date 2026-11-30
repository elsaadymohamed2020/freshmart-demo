import type { Config } from 'tailwindcss';

/* "Nile Harvest" tokens. Every colour is an RGB-triplet CSS variable (see globals.css).
   Forest green carries the brand, mint is the soft secondary, amber is reserved for
   promotions (flash sales, coupons, discounts) and nothing else. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-jakarta)', 'var(--font-plex-ar)', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['var(--font-jakarta)', 'var(--font-alexandria)', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: v('canvas'),
        inset: v('inset'),
        surface: v('surface'),
        raised: v('raised'),
        line: { DEFAULT: v('line'), strong: v('line-strong') },
        ink: v('ink'),
        muted: v('muted'),
        subtle: v('subtle'),
        brand: { DEFAULT: v('brand'), deep: v('brand-deep'), ink: v('on-brand') },
        mint: { DEFAULT: v('mint'), strong: v('mint-strong'), ink: v('mint-ink') },
        promo: { DEFAULT: v('promo'), soft: v('promo-soft'), ink: v('promo-ink') },
        info: { DEFAULT: v('info'), soft: v('info-soft') },
        ok: { DEFAULT: v('ok'), soft: v('ok-soft') },
        alert: { DEFAULT: v('alert'), soft: v('alert-soft') },
      },
      fontSize: {
        micro: ['0.6875rem', '1rem'],
        caption: ['0.75rem', '1.125rem'],
        small: ['0.8125rem', '1.25rem'],
        body: ['0.9375rem', '1.5rem'],
        lead: ['1.0625rem', '1.7rem'],
      },
      borderRadius: { sm: '6px', md: '10px', lg: '14px', xl: '18px', '2xl': '22px', '3xl': '28px', '4xl': '36px' },
      boxShadow: {
        card: '0 1px 0 rgb(24 35 29 / 0.04), 0 8px 24px -16px rgb(24 35 29 / 0.18)',
        lift: '0 2px 0 rgb(24 35 29 / 0.03), 0 22px 44px -24px rgb(24 35 29 / 0.32)',
        float: '0 30px 70px -32px rgb(16 32 24 / 0.45)',
        ring: '0 0 0 1px rgb(var(--line))',
      },
      transitionTimingFunction: { out: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      maxWidth: { site: '1320px' },
    },
  },
  plugins: [],
};

export default config;
