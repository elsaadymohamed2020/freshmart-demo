'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Heart, Home, MapPin, PackageOpen, RotateCcw } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Order } from '@/store/types';
import { addressLine } from '@/lib/delivery';
import { customerStats } from '@/lib/pricing';
import { Badge, Empty, Img, Iso, Segmented, type Tone } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import ProductCard from './ProductCard';
import { useStatusText } from './TrackView';
import { cn } from '@/lib/utils';

const TONE: Record<Order['status'], Tone> = { new: 'info', preparing: 'info', out: 'ink', delivered: 'ok', cancelled: 'neutral' };

function OrderRow({ o }: { o: Order }) {
  const { tx, money, dayLabel, clock } = useLang();
  const store = useStore();
  const toast = useToast();
  const text = useStatusText();
  const active = o.status !== 'delivered' && o.status !== 'cancelled';
  const flow = ['new', 'preparing', 'out', 'delivered'];
  const idx = flow.indexOf(o.status);
  const count = o.items.reduce((a, i) => a + i.qty, 0);
  return (
    <li className={cn('card min-w-0 p-4 sm:p-5', active && 'border-brand/40 shadow-card')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <b className="text-small font-semibold text-ink"><Iso>{o.id}</Iso></b>
            <Badge tone={TONE[o.status]} dot={active}>{text(o.status)}</Badge>
          </div>
          <p className="mt-1 text-caption text-subtle">
            {dayLabel(o.createdAt)} · <bdi className="num">{clock(o.createdAt)}</bdi> · <bdi className="num">{count}</bdi> {tx('منتج', 'items')}
          </p>
        </div>
        <b className="num text-body font-bold text-ink">{money(o.total)}</b>
      </div>
      {active && (
        <div className="mt-4 grid grid-cols-4 gap-1.5">
          {flow.map((s, i) => (
            <span key={s} className={cn('h-1.5 rounded-full transition-colors duration-500', idx >= i ? 'bg-brand' : 'bg-line')} />
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex -space-x-2 rtl:space-x-reverse">
          {o.items.slice(0, 4).map((it) => {
            const p = store.productById(it.pid);
            return (
              <span key={`${it.pid}|${it.vid}`} className="tile h-10 w-10 rounded-full ring-2 ring-surface">
                {p && <Img src={p.img} alt="" />}
              </span>
            );
          })}
          {o.items.length > 4 && <span className="num flex h-10 w-10 items-center justify-center rounded-full bg-raised text-caption font-semibold text-muted ring-2 ring-surface">+{o.items.length - 4}</span>}
        </div>
        <div className="flex gap-2">
          {o.status === 'delivered' && (
            <button
              type="button"
              onClick={() => {
                const n = store.reorder(o.id);
                toast(n ? tx('رجّعنا الطلب للسلة', 'Added back to your basket') : tx('المنتجات دي مش متاحة دلوقتي', 'These items aren’t available now'));
              }}
              className="btn-soft h-9 px-3.5 text-caption"
            >
              <RotateCcw size={14} /> {tx('اطلبه تاني', 'Reorder')}
            </button>
          )}
          <Link href={`/track/${o.id}`} className={cn('h-9 px-3.5 text-caption', active ? 'btn-brand' : 'btn-line')}>
            {active ? tx('تابع الطلب', 'Track') : tx('التفاصيل', 'Details')}
            <ArrowLeft size={14} className="ltr:-scale-x-100" />
          </Link>
        </div>
      </div>
    </li>
  );
}

export default function AccountView() {
  const { tx, nm, money, lang, locale } = useLang();
  const store = useStore();
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses'>('orders');

  if (!store.ready) return <div className="wrap pt-10"><div className="skeleton h-40 w-full rounded-3xl" /></div>;

  const me = store.me;
  const stats = customerStats(me, store.s.orders);
  const orders = store.myOrders;
  const active = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
  const past = orders.filter((o) => !active.includes(o));
  const saved = orders.reduce((a, o) => a + o.discount + o.items.reduce((b, i) => b + ((i.was ?? i.price) - i.price) * i.qty, 0), 0);
  const wish = store.s.wishlist.map((id) => store.productById(id)).filter((p) => p && p.active);
  const zone = store.zoneById(me.zone);

  return (
    <div className="wrap max-w-[1100px] pt-6 lg:pt-10">
      <div className="flex flex-wrap items-center gap-5 rounded-[28px] bg-brand p-6 text-brand-ink sm:p-8">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-mint-strong font-display text-[1.6rem] text-brand-deep">{nm(me.name).charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <span className="text-caption opacity-75">{tx('أهلاً', 'Welcome back')}</span>
          <h1 className="font-display text-[clamp(1.5rem,3vw,2.1rem)] leading-tight">{nm(me.name)}</h1>
          <p className="mt-0.5 text-small opacity-80">
            <bdi className="ltr num">{me.phone}</bdi> · {zone ? nm(zone.name) : ''} · {tx('معانا من', 'Member since')} {new Date(me.joinedAt).toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <dl className="grid w-full grid-cols-3 divide-x divide-white/15 rounded-2xl bg-white/10 py-3 text-center sm:w-auto rtl:divide-x-reverse [&>div]:min-w-0 [&>div]:px-2 sm:[&>div]:px-5">
          {[
            { k: tx('طلب', 'Orders'), v: String(stats.orders) },
            { k: tx('وفّرت', 'Saved'), v: money(saved) },
            { k: tx('في المفضلة', 'Saved items'), v: String(wish.length) },
          ].map((x) => (
            <div key={x.k}>
              <dd className="num font-display text-[1.15rem]">{x.v}</dd>
              <dt className="text-micro opacity-75">{x.k}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-8">
        <Segmented
          id="acct"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'orders', label: tx('طلباتي', 'Orders') },
            { value: 'wishlist', label: tx('المفضلة', 'Wishlist') },
            { value: 'addresses', label: tx('العناوين', 'Addresses') },
          ]}
        />
      </div>

      <div className="mt-6">
        {tab === 'orders' &&
          (orders.length ? (
            <div className="space-y-8">
              {active.length > 0 && (
                <section>
                  <h2 className="mb-3 text-small font-semibold text-ink">{tx('شغالين دلوقتي', 'In progress')}</h2>
                  <ul className="space-y-3">{active.map((o) => <OrderRow key={o.id} o={o} />)}</ul>
                </section>
              )}
              {past.length > 0 && (
                <section>
                  <h2 className="mb-3 text-small font-semibold text-ink">{tx('طلبات قديمة', 'Past orders')}</h2>
                  <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{past.map((o) => <OrderRow key={o.id} o={o} />)}</ul>
                </section>
              )}
            </div>
          ) : (
            <Empty icon={<PackageOpen size={24} />} title={tx('لسه ما طلبتش حاجة', 'No orders yet')} action={<Link href="/shop" className="btn-brand h-11 px-6 text-small">{tx('ابدأ التسوق', 'Start shopping')}</Link>} />
          ))}

        {tab === 'wishlist' &&
          (wish.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {wish.map((p) => <ProductCard key={p!.id} p={p!} />)}
            </div>
          ) : (
            <Empty icon={<Heart size={24} />} title={tx('المفضلة فاضية', 'Nothing saved yet')} sub={tx('دوس على القلب على أي منتج عشان ترجعله بسرعة.', 'Tap the heart on any product to find it fast later.')} />
          ))}

        {tab === 'addresses' && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {store.s.addresses.map((a) => {
              const z = store.zoneById(a.zone);
              return (
                <li key={a.id} className="card flex items-start gap-3.5 p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-mint-ink">{a.id === 'addr-home' ? <Home size={17} /> : <MapPin size={17} />}</span>
                  <span>
                    <b className="block text-small font-semibold text-ink">{nm(a.label)} · <span className="font-normal text-subtle">{z ? nm(z.name) : ''}</span></b>
                    <span className="mt-1 block text-small leading-relaxed text-muted">{addressLine(a, lang)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
