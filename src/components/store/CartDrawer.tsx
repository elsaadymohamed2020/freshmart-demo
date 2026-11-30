'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ShoppingBasket, Tag, Truck, X } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { CouponCheck, Totals } from '@/lib/pricing';
import { Drawer, Empty, Img, Iso, Stepper } from '@/components/ui/kit';
import { EASE, cn } from '@/lib/utils';
import { PriceBlock } from './ProductCard';

export function couponMessage(res: CouponCheck, tx: (a: string, e: string) => string, money: (n: number) => string) {
  if (res.ok) return '';
  switch (res.reason) {
    case 'invalid':
      return tx('الكود ده مش موجود. اتأكد من الحروف.', 'That code doesn’t exist. Check the spelling.');
    case 'inactive':
      return tx('الكود ده متوقف دلوقتي.', 'That code is paused right now.');
    case 'expired':
      return tx('الكود ده انتهت صلاحيته.', 'That code has expired.');
    case 'limit':
      return tx('الكود ده خلص عدد استخداماته.', 'That code has reached its limit.');
    case 'first':
      return tx('الكود ده لأول طلب بس.', 'That code is for first orders only.');
    case 'min':
      return tx(`الكود ده للطلبات من ${money(res.coupon?.min ?? 0)}.`, `That code needs an order of ${money(res.coupon?.min ?? 0)}.`);
  }
}

/** Coupon input + applied state, shared by the cart drawer and checkout. */
export function CouponField({ className }: { className?: string }) {
  const { tx, money, nm } = useLang();
  const store = useStore();
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(false);
  const applied = store.coupon;

  if (store.couponCode && applied) {
    return (
      <div className={cn('rounded-xl border px-3.5 py-2.5', applied.ok ? 'border-promo/50 bg-promo-soft' : 'border-alert/30 bg-alert-soft', className)}>
        <div className="flex items-center gap-2.5">
          <Tag size={15} className={applied.ok ? 'text-promo-ink' : 'text-alert'} />
          <span className="min-w-0 flex-1">
            <b className="block text-small font-semibold text-ink">
              <Iso>{store.couponCode}</Iso>
            </b>
            <span className={cn('block text-caption', applied.ok ? 'text-promo-ink' : 'text-alert')}>
              {applied.ok ? nm(applied.coupon.label) : couponMessage(applied, tx, money)}
            </span>
          </span>
          <button type="button" onClick={store.removeCoupon} aria-label={tx('شيل الكوبون', 'Remove coupon')} className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink">
            <X size={15} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 text-small font-semibold text-brand hover:underline">
          <Tag size={15} /> {tx('عندك كود خصم؟', 'Have a promo code?')}
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!code.trim()) return;
            const res = store.applyCoupon(code);
            setErr(res.ok ? '' : couponMessage(res, tx, money));
            if (res.ok) setCode('');
          }}
          className="space-y-1.5"
        >
          <div className="flex gap-2">
            <input
              data-autofocus
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setErr('');
              }}
              placeholder={tx('مثلاً FRESH15', 'e.g. FRESH15')}
              className="field ltr h-11 flex-1 text-start uppercase tracking-wide"
              dir="ltr"
              aria-label={tx('كود الخصم', 'Promo code')}
            />
            <button type="submit" className="btn-ink h-11 px-5 text-small">{tx('طبّق', 'Apply')}</button>
          </div>
          {err && <p className="text-caption text-alert">{err}</p>}
        </form>
      )}
    </div>
  );
}

export function TotalsRows({ t, deliveryKnown = true, className }: { t: Totals; deliveryKnown?: boolean; className?: string }) {
  const { tx, money } = useLang();
  const row = 'flex items-center justify-between gap-3';
  return (
    <dl className={cn('space-y-2 text-small', className)}>
      <div className={row}>
        <dt className="text-muted">{tx('المجموع', 'Subtotal')}</dt>
        <dd className="num font-medium text-ink">{money(t.subtotal + t.savings)}</dd>
      </div>
      {t.savings > 0 && (
        <div className={row}>
          <dt className="text-muted">{tx('خصومات العروض', 'Offer savings')}</dt>
          <dd className="num font-medium text-promo-ink">−{money(t.savings)}</dd>
        </div>
      )}
      {t.discount > 0 && (
        <div className={row}>
          <dt className="text-muted">
            {tx('كوبون', 'Coupon')} <Iso className="text-caption">{t.coupon?.code}</Iso>
          </dt>
          <dd className="num font-medium text-promo-ink">−{money(t.discount)}</dd>
        </div>
      )}
      <div className={row}>
        <dt className="text-muted">{tx('التوصيل', 'Delivery')}</dt>
        <dd className={cn('num font-medium', t.delivery === 0 ? 'text-ok' : 'text-ink')}>
          {t.delivery === 0 ? tx('مجاني', 'Free') : money(t.delivery)}
          {!deliveryKnown && t.delivery > 0 && <span className="text-caption text-subtle"> {tx('تقريباً', 'est.')}</span>}
        </dd>
      </div>
      {t.express > 0 && (
        <div className={row}>
          <dt className="text-muted">{tx('توصيل سريع', 'Express')}</dt>
          <dd className="num font-medium text-ink">{money(t.express)}</dd>
        </div>
      )}
      <div className={cn(row, 'border-t border-line pt-3 text-body')}>
        <dt className="font-semibold text-ink">{tx('الإجمالي', 'Total')}</dt>
        <dd className="num text-[1.15rem] font-bold text-ink">{money(t.total)}</dd>
      </div>
    </dl>
  );
}

export function FreeDeliveryBar({ toFree }: { toFree: number }) {
  const { tx, money } = useLang();
  const pct = Math.min(100, ((BRAND.freeDeliveryOver - toFree) / BRAND.freeDeliveryOver) * 100);
  return (
    <div className="rounded-xl bg-mint/60 px-4 py-3">
      <p className="flex items-center gap-2 text-small font-medium text-mint-ink">
        {toFree > 0 ? <Truck size={16} /> : <Check size={16} />}
        {toFree > 0 ? (
          <span>
            {tx('ضيف', 'Add')} <bdi className="num font-bold">{money(toFree)}</bdi> {tx('كمان والتوصيل يبقى مجاني', 'more for free delivery')}
          </span>
        ) : (
          tx('التوصيل عليك مجاني', 'Delivery is on us')
        )}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
        <motion.div className="h-full origin-[inline-start] rounded-full bg-brand" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: EASE }} />
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const router = useRouter();
  const items = store.cartItems;
  const t = store.quote(store.me.zone, false);
  const ids = new Set(items.map((i) => i.p.id));
  const extras = ['baladi-bread', 'eggs', 'milk', 'herbs', 'lemon', 'domiati'].map((id) => store.productById(id)).filter((p) => p && p.active && !ids.has(p.id) && p.variants[0].stock > 0).slice(0, 3);

  return (
    <Drawer
      open={store.cartOpen}
      onClose={() => store.setCartOpen(false)}
      title={
        <span className="flex items-center gap-2">
          {tx('سلتك', 'Your basket')}
          {store.cartCount > 0 && <span className="num rounded-full bg-raised px-2 py-0.5 text-caption font-semibold text-muted">{store.cartCount}</span>}
        </span>
      }
      footer={
        items.length > 0 && (
          <div className="space-y-4">
            <CouponField />
            <TotalsRows t={t} deliveryKnown={false} />
            <button
              type="button"
              onClick={() => {
                store.setCartOpen(false);
                router.push('/checkout');
              }}
              className="btn-brand h-12 w-full text-body"
            >
              {tx('كمّل الطلب', 'Checkout')} · <bdi className="num">{money(t.total)}</bdi>
            </button>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <Empty
          icon={<ShoppingBasket size={24} />}
          title={tx('السلة فاضية', 'Your basket is empty')}
          sub={tx('ابدأ بالخضار والفاكهة المتقطفة النهاردة الصبح.', 'Start with produce picked this morning.')}
          action={
            <Link href="/shop" onClick={() => store.setCartOpen(false)} className="btn-brand h-11 px-6 text-small">
              {tx('تسوّق دلوقتي', 'Start shopping')}
            </Link>
          }
        />
      ) : (
        <div className="space-y-5 p-5">
          <FreeDeliveryBar toFree={t.toFree} />
          <ul className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {items.map((i) => (
                <motion.li key={i.line.key} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} className="flex gap-3 py-3.5 first:pt-0">
                  <Link href={`/product/${i.p.id}`} onClick={() => store.setCartOpen(false)} className="tile h-[72px] w-[72px] shrink-0 rounded-xl">
                    <Img src={i.p.img} alt="" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <b className="block truncate text-small font-semibold text-ink">{nm(i.p.name)}</b>
                        <span className="text-caption text-subtle">{nm(i.v.label)}</span>
                      </div>
                      <span className="num shrink-0 text-small font-semibold text-ink">{money(i.price.price * i.line.qty)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      {i.max <= 0 ? (
                        <span className="text-caption font-medium text-alert">{tx('نفدت — مش هتتحسب', 'Sold out — won’t be charged')}</span>
                      ) : (
                        <PriceBlock price={i.price.price} was={i.price.was} className="text-caption [&_b]:text-small" />
                      )}
                      <Stepper size="sm" value={i.line.qty} max={i.max} removable onChange={(n) => store.setQty(i.line.key, n)} />
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {extras.length > 0 && (
            <div>
              <h4 className="mb-2.5 text-small font-semibold text-ink">{tx('ناقصك حاجة؟', 'Forgetting something?')}</h4>
              <div className="grid grid-cols-3 gap-2.5">
                {extras.map((p) => {
                  const v = p!.variants[0];
                  const pr = store.price(p!, v);
                  return (
                    <button key={p!.id} type="button" onClick={() => store.addToCart(p!.id, v.id, 1, false)} className="group rounded-xl border border-line bg-surface p-2 text-start transition-colors hover:border-ink">
                      <span className="tile block aspect-square rounded-lg">
                        <Img src={p!.img} alt="" />
                      </span>
                      <span className="mt-1.5 block truncate text-caption font-medium text-ink">{nm(p!.name)}</span>
                      <span className="flex items-center justify-between">
                        <span className="num text-caption text-muted">{money(pr.price)}</span>
                        <span className="text-small font-bold text-brand">+</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
