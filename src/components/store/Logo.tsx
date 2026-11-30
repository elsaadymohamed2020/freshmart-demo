'use client';

import Link from 'next/link';
import { useLang } from '@/lib/lang';
import { cn } from '@/lib/utils';

/** Leaf-in-a-basket mark: a stand-in until the client sends a real logo. */
export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-[30%] bg-brand', className)} style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 32 32" width={size * 0.66} height={size * 0.66} fill="none">
        <path d="M6 15.5h20l-2.2 9.1a2.6 2.6 0 0 1-2.53 1.98H10.73a2.6 2.6 0 0 1-2.53-1.98L6 15.5Z" fill="rgb(var(--mint-strong))" />
        <path d="M16.4 14.2c0-5.2 3.4-8.6 9-8.9-.3 5.6-3.7 8.9-9 8.9Z" fill="#fff" />
        <path d="M15.6 14.2c0-3.4-2.3-5.9-6.2-6.1.2 3.9 2.5 6.1 6.2 6.1Z" fill="#fff" opacity=".7" />
        <path d="M11 19.5v3.4M16 19.5v3.4M21 19.5v3.4" stroke="rgb(var(--brand))" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({ href = '/', className, sub }: { href?: string; className?: string; sub?: string }) {
  const { lang } = useLang();
  return (
    <Link href={href} className={cn('flex items-center gap-2.5', className)} aria-label="FreshMart">
      <LogoMark />
      <span className="leading-none">
        <span className={cn('block font-display text-[1.2rem] text-brand', lang === 'en' && 'tight')}>{lang === 'ar' ? 'فريش مارت' : 'FreshMart'}</span>
        {sub && <span className="mt-1 block text-micro font-medium text-subtle">{sub}</span>}
      </span>
    </Link>
  );
}
