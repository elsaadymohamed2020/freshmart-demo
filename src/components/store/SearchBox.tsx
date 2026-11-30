'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpLeft, Search, X } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import { Img } from '@/components/ui/kit';
import { EASE, cn } from '@/lib/utils';
import type { Product } from '@/store/types';

/** Arabic-aware matching: ignores hamza/ta-marbuta/alef-maqsura variants and diacritics. */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ً-ٟ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
export function matches(p: Product, q: string) {
  const n = norm(q);
  if (!n) return true;
  const hay = norm(`${p.name.ar} ${p.name.en} ${p.origin?.ar ?? ''} ${p.origin?.en ?? ''} ${p.cat}`);
  return n.split(/\s+/).every((w) => hay.includes(w));
}

export default function SearchBox({ className, autoFocus, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const results = useMemo(() => (q.trim() ? store.products.filter((p) => matches(p, q)).slice(0, 6) : []), [q, store.products]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  useEffect(() => setHi(0), [q]);

  const go = (href: string) => {
    setOpen(false);
    onDone?.();
    router.push(href);
  };
  const submit = () => {
    if (results[hi] && open && q.trim()) return go(`/product/${results[hi].id}`);
    go(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  return (
    <div ref={ref} className={cn('relative', className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex h-11 items-center gap-2 rounded-full border border-line bg-surface ps-4 pe-1.5 transition-[border-color,box-shadow] focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgb(var(--mint-strong)/0.5)]"
      >
        <Search size={17} className="shrink-0 text-subtle" />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHi((h) => Math.min(results.length - 1, h + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHi((h) => Math.max(0, h - 1));
            } else if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={tx('دوّر على طماطم، لبن، تمر سيوي…', 'Search tomatoes, milk, Siwa dates…')}
          className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-subtle/80"
          aria-label={tx('بحث', 'Search')}
        />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label={tx('امسح', 'Clear')} className="flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:bg-raised hover:text-ink">
            <X size={15} />
          </button>
        )}
      </form>
      <AnimatePresence>
        {open && q.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-line bg-surface shadow-lift"
          >
            {results.length ? (
              <ul className="py-1.5">
                {results.map((p, i) => {
                  const v = p.variants[0];
                  const pr = store.price(p, v);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setHi(i)}
                        onClick={() => go(`/product/${p.id}`)}
                        className={cn('flex w-full items-center gap-3 px-3 py-2 text-start', hi === i && 'bg-raised')}
                      >
                        <span className="tile h-11 w-11 shrink-0 rounded-xl">
                          <Img src={p.img} alt="" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-small font-semibold text-ink">{nm(p.name)}</b>
                          <span className="block truncate text-caption text-subtle">{nm(v.label)}</span>
                        </span>
                        <span className={cn('num text-small font-semibold', pr.was ? 'text-promo-ink' : 'text-ink')}>{money(pr.price)}</span>
                      </button>
                    </li>
                  );
                })}
                <li className="border-t border-line">
                  <button type="button" onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)} className="flex w-full items-center justify-between px-4 py-2.5 text-small font-medium text-brand hover:bg-raised">
                    {tx(`كل النتايج لـ "${q.trim()}"`, `All results for "${q.trim()}"`)}
                    <ArrowUpLeft size={15} className="ltr:-scale-x-100" />
                  </button>
                </li>
              </ul>
            ) : (
              <p className="px-4 py-6 text-center text-small text-muted">{tx('مفيش نتايج. جرّب كلمة تانية.', 'No matches. Try another word.')}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
