'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, Leaf, PackageSearch, ShoppingBag, Truck, Zap } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Product } from '@/store/types';
import { nextSlot, slotLabel } from '@/lib/delivery';
import { Badge, Countdown, Empty, Img, Iso, Rating, Stepper } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { PriceBlock, TagBadge } from './ProductCard';
import { SectionHead, Shelf } from './Home';
import { cn } from '@/lib/utils';

export default function ProductView({ id }: { id: string }) {
  const { tx, nm, money, lang, dayLabel } = useLang();
  const store = useStore();
  const toast = useToast();
  const p = store.productById(id);
  const [vid, setVid] = useState<string>('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (p && !vid) setVid((p.variants.find((v) => v.stock > 0) ?? p.variants[0]).id);
  }, [p, vid]);
  useEffect(() => setQty(1), [vid]);

  if (!store.ready) {
    return (
      <div className="wrap grid gap-10 pt-8 lg:grid-cols-2">
        <div className="skeleton aspect-square rounded-[32px]" />
        <div className="space-y-4 pt-4">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-10 w-2/3" />
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-24 w-full" />
        </div>
      </div>
    );
  }
  if (!p || !p.active) {
    return (
      <div className="wrap pt-10">
        <Empty icon={<PackageSearch size={24} />} title={tx('المنتج ده مش متاح', 'This product isn’t available')} action={<Link href="/shop" className="btn-brand h-11 px-6 text-small">{tx('ارجع للمتجر', 'Back to the shop')}</Link>} />
      </div>
    );
  }

  const v = p.variants.find((x) => x.id === vid) ?? p.variants[0];
  const pr = store.price(p, v);
  const cat = store.categories.find((c) => c.id === p.cat);
  const inCart = store.qtyInCart(p.id, v.id);
  const room = Math.max(0, v.stock - inCart);
  const wished = store.wished(p.id);
  const next = nextSlot(store.s, store.now);
  const similar = store.products.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 10);

  const avail =
    v.stock <= 0
      ? { tone: 'text-alert', dot: 'bg-alert', t: tx('نفدت الكمية — هترجع قريب', 'Sold out — back soon') }
      : v.stock <= 5
        ? { tone: 'text-alert', dot: 'bg-alert', t: tx(`فاضل ${v.stock} بس`, `Only ${v.stock} left`) }
        : { tone: 'text-ok', dot: 'bg-ok', t: tx('متوفر وجاهز للتوصيل', 'In stock, ready to deliver') };

  const add = () => {
    if (room <= 0) return;
    store.addToCart(p.id, v.id, Math.min(qty, room), false);
    toast(tx('اتضاف للسلة', 'Added to your basket'), { sub: `${nm(p.name)} · ${nm(v.label)} × ${Math.min(qty, room)}` });
  };

  return (
    <div className="pb-24 lg:pb-0">
      <div className="wrap pt-5 lg:pt-8">
        <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-caption text-subtle">
          <Link href="/" className="hover:text-ink">{tx('الرئيسية', 'Home')}</Link>
          <span>/</span>
          {cat && (
            <>
              <Link href={`/shop?cat=${cat.id}`} className="hover:text-ink">{nm(cat.name)}</Link>
              <span>/</span>
            </>
          )}
          <span className="text-muted">{nm(p.name)}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="lg:sticky lg:top-[150px] lg:self-start">
            <div className="tile aspect-square rounded-[28px] lg:rounded-[36px]">
              <Img src={p.img} alt={nm(p.name)} eager />
              <div className="absolute start-4 top-4 flex gap-2">
                {pr.flash ? (
                  <Badge tone="promo" className="gap-1 px-3 py-1 text-caption">
                    <Zap size={12} className="fill-current" /> <bdi className="ltr">-{pr.off}%</bdi>
                  </Badge>
                ) : pr.was ? (
                  <Badge tone="promo" className="px-3 py-1 text-caption"><bdi className="ltr">-{pr.off}%</bdi></Badge>
                ) : (
                  <TagBadge p={p} />
                )}
              </div>
            </div>
          </div>

          <div>
            <span className="kicker">
              {cat ? nm(cat.name) : ''}
              {p.origin && (
                <>
                  <span className="text-line-strong">·</span>
                  <Leaf size={13} /> {tx('من', 'From')} {nm(p.origin)}
                </>
              )}
            </span>
            <h1 className="mt-2 font-display text-[clamp(1.9rem,3.6vw,2.8rem)] leading-tight text-ink">{nm(p.name)}</h1>
            <Rating value={p.rating} count={p.reviews} className="mt-2" />

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PriceBlock price={pr.price} was={pr.was} size="lg" />
              {pr.off ? <Badge tone="promo" className="text-caption"><bdi className="ltr">-{pr.off}%</bdi></Badge> : null}
            </div>
            <p className="mt-1 text-caption text-subtle">{nm(v.label)}{p.weighed ? ` · ${tx('الوزن تقريبي ± ٥٪', 'weight approx. ± 5%')}` : ''}</p>

            {pr.flash && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-promo-soft px-4 py-3">
                <span className="flex items-center gap-2 text-small font-semibold text-promo-ink">
                  <Zap size={15} className="fill-current" /> {nm(pr.flash.title)}
                </span>
                <span className="flex items-center gap-2 text-caption text-promo-ink">
                  {tx('بيخلص بعد', 'Ends in')} <Countdown to={pr.flash.endsAt} className="text-small" />
                </span>
              </div>
            )}

            {p.variants.length > 1 && (
              <div className="mt-7">
                <h2 className="mb-2.5 text-small font-semibold text-ink">{tx('اختار الحجم', 'Choose a size')}</h2>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {p.variants.map((x) => {
                    const xp = store.price(p, x);
                    const on = x.id === v.id;
                    return (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => setVid(x.id)}
                        disabled={x.stock <= 0}
                        className={cn(
                          'rounded-2xl border px-4 py-3 text-start transition-[border-color,box-shadow] disabled:opacity-45',
                          on ? 'border-brand bg-surface shadow-[0_0_0_1px_rgb(var(--brand))]' : 'border-line bg-surface hover:border-ink',
                        )}
                      >
                        <b className="block text-small font-semibold text-ink">{nm(x.label)}</b>
                        <span className={cn('num mt-0.5 block text-caption', xp.was ? 'text-promo-ink' : 'text-muted')}>{x.stock <= 0 ? tx('نفدت', 'Sold out') : money(xp.price)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className={cn('mt-6 flex items-center gap-2 text-small font-medium', avail.tone)}>
              <span className={cn('h-2 w-2 rounded-full', avail.dot)} /> {avail.t}
              {inCart > 0 && <span className="text-subtle">· {tx(`عندك ${inCart} في السلة`, `${inCart} in your basket`)}</span>}
            </p>

            <div className="mt-4 hidden items-center gap-3 lg:flex">
              <Stepper size="lg" value={qty} max={Math.max(1, room)} onChange={(n) => setQty(Math.max(1, n))} />
              <button type="button" onClick={add} disabled={room <= 0} className="btn-brand h-12 flex-1 text-body">
                <ShoppingBag size={18} /> {room <= 0 && v.stock > 0 ? tx('كل الكمية في سلتك', 'All stock is in your basket') : tx('ضيف للسلة', 'Add to basket')} · <bdi className="num">{money(pr.price * qty)}</bdi>
              </button>
              <button type="button" onClick={() => store.toggleWish(p.id)} aria-pressed={wished} aria-label={tx('المفضلة', 'Wishlist')} className="icon-btn h-12 w-12">
                <Heart size={19} className={cn(wished && 'fill-alert text-alert')} />
              </button>
            </div>

            {next && (
              <div className="mt-6 flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-mint-ink">
                  <Truck size={18} />
                </span>
                <p className="text-small leading-snug text-muted">
                  {tx('اطلب دلوقتي يوصلك', 'Order now for delivery')}{' '}
                  <b className="font-semibold text-ink">
                    {dayLabel(new Date(`${next.day}T12:00:00`).getTime())} <bdi className="num">{slotLabel(next.slot, lang)}</bdi>
                  </b>
                  <span className="block text-caption">{tx('التوصيل مجاني للطلبات فوق 600 ج.م', 'Free delivery on orders over EGP 600')}</span>
                </p>
              </div>
            )}

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="font-display text-[1.1rem] text-ink">{tx('عن المنتج', 'About this product')}</h2>
              <p className="mt-2 text-body leading-relaxed text-muted">{nm(p.desc)}</p>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-small">
                {p.origin && (
                  <div>
                    <dt className="text-caption text-subtle">{tx('المنشأ', 'Origin')}</dt>
                    <dd className="font-medium text-ink">{nm(p.origin)}{tx('، مصر', ', Egypt')}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-caption text-subtle">{tx('الحجم', 'Size')}</dt>
                  <dd className="font-medium text-ink">{nm(v.label)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-caption text-subtle">{tx('الحفظ', 'Storage')}</dt>
                  <dd className="text-muted">{cat ? nm(cat.storage) : ''}</dd>
                </div>
                <div>
                  <dt className="text-caption text-subtle">SKU</dt>
                  <dd className="font-medium text-ink"><Iso className="text-caption">{v.sku}</Iso></dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="wrap mt-20">
          <SectionHead kicker={cat ? nm(cat.name) : ''} title={tx('ممكن يعجبك كمان', 'You might also like')} href={`/shop?cat=${p.cat}`} linkLabel={tx('القسم كله', 'Whole aisle')} />
          <Shelf products={similar as Product[]} ready />
        </section>
      )}

      {/* Phones: a sticky add bar above the tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3">
          <Stepper value={qty} max={Math.max(1, room)} onChange={(n) => setQty(Math.max(1, n))} />
          <button type="button" onClick={add} disabled={room <= 0} className="btn-brand h-11 flex-1 text-small">
            {room <= 0 && v.stock > 0 ? tx('كله في السلة', 'All in basket') : tx('ضيف للسلة', 'Add')} · <bdi className="num">{money(pr.price * qty)}</bdi>
          </button>
          <button type="button" onClick={() => store.toggleWish(p.id)} aria-pressed={wished} aria-label={tx('المفضلة', 'Wishlist')} className="icon-btn h-11 w-11">
            <Heart size={17} className={cn(wished && 'fill-alert text-alert')} />
          </button>
        </div>
      </div>
    </div>
  );
}
