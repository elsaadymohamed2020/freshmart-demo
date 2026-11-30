'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, Plus, Zap } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Product } from '@/store/types';
import { Badge, Img, Stepper } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

export function PriceBlock({ price, was, size = 'md', className }: { price: number; was?: number; size?: 'md' | 'lg'; className?: string }) {
  const { money } = useLang();
  return (
    <span className={cn('flex flex-wrap items-baseline gap-x-2 leading-tight', className)}>
      <b className={cn('num font-bold', was ? 'text-promo-ink' : 'text-ink', size === 'lg' ? 'text-[1.6rem]' : 'text-body')}>{money(price)}</b>
      {was && <s className={cn('num text-subtle', size === 'lg' ? 'text-body' : 'text-caption')}>{money(was)}</s>}
    </span>
  );
}

export function TagBadge({ p }: { p: Product }) {
  const { tx } = useLang();
  if (!p.tag) return null;
  const label = { seasonal: tx('موسمي', 'In season'), organic: tx('عضوي', 'Organic'), new: tx('جديد', 'New'), local: tx('بلدي', 'Local') }[p.tag];
  return <Badge tone="mint">{label}</Badge>;
}

export default function ProductCard({ p, className, eager }: { p: Product; className?: string; eager?: boolean }) {
  const { tx, nm } = useLang();
  const store = useStore();
  const toast = useToast();
  const firstInStock = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  const [vid, setVid] = useState(firstInStock.id);
  const v = p.variants.find((x) => x.id === vid) ?? firstInStock;
  const pr = store.price(p, v);
  const qty = store.ready ? store.qtyInCart(p.id, v.id) : 0;
  const out = v.stock <= 0;
  const wished = store.ready && store.wished(p.id);

  return (
    <article className={cn('group flex min-w-0 flex-col', className)}>
      <div className="tile aspect-square rounded-2xl">
        <Link href={`/product/${p.id}`} aria-label={nm(p.name)} className="absolute inset-0">
          <Img src={p.img} alt={nm(p.name)} eager={eager} className={cn('transition-transform duration-700 ease-out group-hover:scale-[1.04]', out && 'opacity-60 grayscale-[35%]')} />
        </Link>
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between">
          {pr.flash ? (
            <Badge tone="promo" className="gap-1">
              <Zap size={11} className="fill-current" />
              <bdi className="ltr">-{pr.off}%</bdi>
            </Badge>
          ) : pr.was ? (
            <Badge tone="promo"><bdi className="ltr">-{pr.off}%</bdi></Badge>
          ) : (
            <TagBadge p={p} />
          )}
          <span />
        </div>
        <button
          type="button"
          onClick={() => {
            store.toggleWish(p.id);
            toast(wished ? tx('اتشال من المفضلة', 'Removed from wishlist') : tx('اتضاف للمفضلة', 'Saved to wishlist'));
          }}
          aria-label={tx('المفضلة', 'Wishlist')}
          aria-pressed={wished}
          className="absolute end-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-ink shadow-sm transition-transform hover:scale-105"
        >
          <Heart size={15} className={cn(wished && 'fill-alert text-alert')} />
        </button>
        {out && (
          <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-surface/95 py-1.5 text-center text-caption font-semibold text-muted">{tx('نفدت الكمية', 'Sold out')}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <Link href={`/product/${p.id}`} className="line-clamp-2 text-body font-semibold leading-snug text-ink hover:text-brand">
          {nm(p.name)}
        </Link>
        {p.variants.length > 1 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {p.variants.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setVid(x.id)}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-caption transition-colors',
                  x.id === v.id ? 'border-ink bg-ink text-surface' : 'border-line text-muted hover:border-ink hover:text-ink',
                  x.stock <= 0 && 'line-through opacity-50',
                )}
              >
                {nm(x.label)}
              </button>
            ))}
          </div>
        ) : (
          <span className="mt-1 text-caption text-subtle">{nm(v.label)}{p.origin ? ` · ${nm(p.origin)}` : ''}</span>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <PriceBlock price={pr.price} was={pr.was} />
          {qty > 0 ? (
            <Stepper size="sm" value={qty} max={v.stock} removable onChange={(n) => store.setQty(`${p.id}|${v.id}`, n)} className="border-brand" />
          ) : (
            <button
              type="button"
              disabled={out || !store.ready}
              onClick={() => store.addToCart(p.id, v.id, 1, false)}
              aria-label={tx(`ضيف ${nm(p.name)} للسلة`, `Add ${nm(p.name)} to cart`)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-brand-ink transition-[background-color,transform] hover:bg-brand-deep active:scale-95 disabled:bg-line-strong"
            >
              <Plus size={18} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function CardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-square rounded-2xl" />
      <div className="skeleton mt-3 h-4 w-3/4" />
      <div className="skeleton mt-2 h-3 w-1/3" />
      <div className="skeleton mt-4 h-5 w-1/2" />
    </div>
  );
}
