'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bike, Check, CircleCheckBig, ClipboardList, Home, Package, PackageSearch, Phone, RotateCcw, Truck, X } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang, useNow } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Order, OrderStatus } from '@/store/types';
import { addressLine, etaWindow, slotLabel } from '@/lib/delivery';
import { Empty, Img, Iso, Modal } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { EASE, clamp, cn } from '@/lib/utils';

export function useStatusText() {
  const { tx } = useLang();
  return (s: OrderStatus) =>
    ({
      new: tx('استلمنا طلبك', 'Order received'),
      preparing: tx('بنجهّز طلبك', 'Packing your order'),
      out: tx('المندوب في الطريق', 'On the way'),
      delivered: tx('اتسلّم', 'Delivered'),
      cancelled: tx('اتلغى', 'Cancelled'),
    })[s];
}

/* Cubic route from the store (bottom-start) to home (top-end), in a 600×300 box. */
const P0 = [70, 230], P1 = [210, 250], P2 = [330, 70], P3 = [530, 80];
const bez = (t: number) => {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * P0[i] + 3 * u * u * t * P1[i] + 3 * u * t * t * P2[i] + t * t * t * P3[i]);
};

function RouteMap({ progress, status }: { progress: number; status: OrderStatus }) {
  const { tx } = useLang();
  const [x, y] = bez(progress);
  const moving = status === 'out';
  return (
    <div className="relative overflow-clip rounded-2xl bg-[#EEF0E6]">
      <svg viewBox="0 0 600 300" className="block h-auto w-full" aria-hidden>
        {/* street grid */}
        <g stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity=".9">
          <path d="M-10 120 H610 M-10 200 H610 M120 -10 V310 M260 -10 V310 M420 -10 V310" />
        </g>
        <g stroke="#fff" strokeWidth="5" opacity=".7">
          <path d="M-10 40 H610 M-10 270 H610 M50 -10 V310 M340 -10 V310 M500 -10 V310" />
        </g>
        {/* Nile */}
        <path d="M-20 10 C 120 40, 160 150, 90 310" stroke="#BFD9E3" strokeWidth="26" fill="none" strokeLinecap="round" />
        {/* parks */}
        <rect x="440" y="140" width="120" height="70" rx="14" fill="#D7E8D2" />
        <rect x="150" y="10" width="90" height="60" rx="14" fill="#D7E8D2" />
        {/* route */}
        <path d={`M${P0} C${P1} ${P2} ${P3}`} stroke="rgb(var(--brand))" strokeOpacity=".18" strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d={`M${P0} C${P1} ${P2} ${P3}`} stroke="rgb(var(--brand))" strokeWidth="3" fill="none" strokeLinecap="round" className={cn(moving && 'route-flow')} strokeDasharray={moving ? undefined : '2 10'} />
        {/* store */}
        <g transform={`translate(${P0[0]} ${P0[1]})`}>
          <circle r="17" fill="rgb(var(--brand))" />
          <path d="M-7 -2h14l-1.6 7a2 2 0 0 1-2 1.5h-6.8a2 2 0 0 1-2-1.5L-7 -2Z" fill="rgb(var(--mint-strong))" />
          <path d="M0.4 -3.5c0-3.6 2.4-6 6.3-6.2-.2 3.9-2.6 6.2-6.3 6.2Z" fill="#fff" />
        </g>
        {/* home */}
        <g transform={`translate(${P3[0]} ${P3[1]})`}>
          <circle r="17" fill="#fff" stroke="rgb(var(--brand))" strokeWidth="2.5" />
          <path d="M-7 1 0-6l7 7v6.5h-4.5V3h-5v4.5H-7Z" fill="rgb(var(--brand))" />
        </g>
      </svg>
      {/* courier */}
      <motion.div
        className="absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-promo text-ink shadow-lift ring-4 ring-white"
        initial={false}
        animate={{ left: `${(x / 600) * 100}%`, top: `${(y / 300) * 100}%` }}
        transition={{ duration: 1.2, ease: EASE }}
        style={{ opacity: status === 'new' || status === 'cancelled' ? 0 : 1 }}
      >
        {status === 'delivered' ? <Check size={16} strokeWidth={3} /> : <Bike size={17} />}
      </motion.div>
      <div className="absolute start-3 top-3 flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-micro font-semibold text-ink shadow-card">
        <span className="live-dot text-ok" /> {tx('مباشر', 'Live')}
      </div>
    </div>
  );
}

function Steps({ o }: { o: Order }) {
  const { clock } = useLang();
  const text = useStatusText();
  const flow: OrderStatus[] = ['new', 'preparing', 'out', 'delivered'];
  const idx = flow.indexOf(o.status);
  const icons = [ClipboardList, Package, Truck, Home];
  return (
    <ol className="grid grid-cols-4 gap-2">
      {flow.map((s, i) => {
        const done = idx >= i;
        const at = o.timeline.find((t) => t.s === s)?.at;
        const Icon = icons[i];
        return (
          <li key={s} className="relative">
            {i > 0 && <span className={cn('absolute end-[calc(50%+22px)] top-5 h-0.5 w-[calc(100%-44px+0.5rem)] rounded-full transition-colors duration-700', done ? 'bg-brand' : 'bg-line')} />}
            <div className="flex flex-col items-center text-center">
              <motion.span
                initial={false}
                animate={{ scale: idx === i ? 1.08 : 1 }}
                className={cn('relative z-10 flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-500', done ? 'bg-brand text-brand-ink' : 'bg-raised text-subtle')}
              >
                <Icon size={17} />
              </motion.span>
              <span className={cn('mt-2 text-caption font-semibold leading-tight', done ? 'text-ink' : 'text-subtle')}>{text(s)}</span>
              <span className="num mt-0.5 text-micro text-subtle">{at ? <bdi className="ltr">{clock(at)}</bdi> : '—'}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function TrackView({ id }: { id: string }) {
  const { tx, nm, money, lang, clock, dayLabel } = useLang();
  const store = useStore();
  const toast = useToast();
  const params = useSearchParams();
  const now = useNow(5000);
  const text = useStatusText();
  const [fresh, setFresh] = useState(false);
  const [cancelAsk, setCancelAsk] = useState(false);
  const o = store.orderById(id);
  const prevStatus = useState<{ v: OrderStatus | null }>({ v: null })[0];

  useEffect(() => {
    if (params.get('new') === '1') {
      setFresh(true);
      window.history.replaceState(null, '', `/track/${id}`);
    }
  }, [params, id]);

  // Announce status changes made in the admin (arriving through the storage event).
  useEffect(() => {
    if (!o) return;
    if (prevStatus.v && prevStatus.v !== o.status) toast(text(o.status), { sub: tx(`طلب ${o.id}`, `Order ${o.id}`) });
    prevStatus.v = o.status;
  }, [o?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!store.ready) return <div className="wrap pt-10"><div className="skeleton h-72 w-full rounded-3xl" /></div>;
  if (!o) {
    return (
      <div className="wrap pt-10">
        <Empty icon={<PackageSearch size={24} />} title={tx('مش لاقيين الطلب ده', 'We can’t find that order')} sub={tx('اتأكد من رقم الطلب أو افتح طلباتك من حسابك.', 'Check the order number, or open your orders from your account.')} action={<Link href="/account" className="btn-brand h-11 px-6 text-small">{tx('طلباتي', 'My orders')}</Link>} />
      </div>
    );
  }

  const zone = store.zoneById(o.address.zone);
  const [from, to] = etaWindow(o, zone, store.s.slots);
  const outAt = o.timeline.find((t) => t.s === 'out')?.at;
  const tripMs = (zone?.eta ?? 40) * 0.6 * 60000;
  const progress = o.status === 'delivered' ? 1 : o.status === 'out' && outAt ? clamp((now - outAt) / tripMs, 0.06, 0.92) : 0;
  const courier = o.courier ? store.staffById(o.courier) : undefined;
  const minsLeft = outAt ? Math.max(2, Math.round((outAt + tripMs - now) / 60000)) : 0;
  const slot = store.slotById(o.slot);

  const headline =
    o.status === 'cancelled'
      ? tx('الطلب ده اتلغى', 'This order was cancelled')
      : o.status === 'delivered'
        ? tx('طلبك وصل. بالهنا والشفا!', 'Delivered. Enjoy!')
        : o.status === 'out'
          ? tx(`المندوب في الطريق — حوالي ${minsLeft} دقيقة`, `On the way — about ${minsLeft} min`)
          : o.status === 'preparing'
            ? tx('بنجهّز طلبك دلوقتي', 'We’re packing your order')
            : tx('استلمنا طلبك وهنبدأ نجهّزه', 'Order received — packing starts shortly');

  const payText = { cod: tx('كاش عند الاستلام', 'Cash on delivery'), instapay: 'InstaPay', card: tx('كارت', 'Card') }[o.pay.method];
  const payState = { cod: tx('هيتدفع للمندوب', 'To pay on delivery'), awaiting: tx('مستني التحويل', 'Awaiting transfer'), paid: tx('مدفوع', 'Paid'), refunded: tx('اترد', 'Refunded') }[o.pay.status];

  return (
    <div className="wrap max-w-[1100px] pt-6 lg:pt-10">
      <AnimatePresence>
        {fresh && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }} transition={{ duration: 0.5, ease: EASE }} className="mb-6 flex items-start gap-4 rounded-2xl bg-brand p-5 text-brand-ink">
            <CircleCheckBig size={26} className="mt-0.5 shrink-0 text-mint-strong" />
            <div className="min-w-0 flex-1">
              <b className="block font-display text-[1.1rem]">{tx('تم! طلبك اتسجّل.', 'Done! Your order is in.')}</b>
              <p className="mt-1 text-small opacity-85">
                {tx('هتلاقي حالته هنا وبتتحدّث لوحدها. رقم الطلب', 'Its status updates here on its own. Order number')} <Iso className="font-semibold">{o.id}</Iso>
                {o.pay.method === 'instapay' && tx(` — حوّل ${money(o.total)} على ${BRAND.instapay}.`, ` — send ${money(o.total)} to ${BRAND.instapay}.`)}
              </p>
            </div>
            <button type="button" onClick={() => setFresh(false)} aria-label={tx('اقفل', 'Close')} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="kicker">
            {tx('طلب', 'Order')} <Iso>{o.id}</Iso> · <bdi className="ltr num">{clock(o.createdAt)}</bdi>
          </span>
          <h1 className={cn('mt-1.5 font-display text-[clamp(1.6rem,3.2vw,2.3rem)] leading-tight', o.status === 'cancelled' ? 'text-alert' : 'text-ink')}>{headline}</h1>
          {o.status !== 'cancelled' && o.status !== 'delivered' && (
            <p className="mt-1 text-small text-muted">
              {tx('الميعاد المتوقع', 'Expected')}{' '}
              <b className="font-semibold text-ink">
                {o.slot === 'express' ? (
                  <bdi className="ltr num">{`${clock(from)} – ${clock(to)}`}</bdi>
                ) : (
                  <>
                    {dayLabel(from)} <bdi className="ltr num">{slot ? slotLabel(slot, lang) : ''}</bdi>
                  </>
                )}
              </b>
            </p>
          )}
        </div>
        <Link href="/account" className="text-small font-semibold text-brand hover:underline">{tx('كل طلباتي', 'All my orders')}</Link>
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="card p-5 sm:p-6">
            {o.status === 'cancelled' ? (
              <p className="text-small text-muted">{tx('لو ده حصل بالغلط كلّمنا على', 'If this was a mistake, call us on')} <bdi className="ltr num font-semibold text-ink">{BRAND.hotline}</bdi>.</p>
            ) : (
              <Steps o={o} />
            )}
          </div>
          {o.status !== 'cancelled' && (
            <div className="card overflow-clip p-2">
              <RouteMap progress={progress} status={o.status} />
              {courier && (o.status === 'out' || o.status === 'delivered') && (
                <div className="flex items-center gap-3.5 p-3 pt-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint font-display text-body text-mint-ink">{nm(courier.name).charAt(0)}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-small font-semibold text-ink">{nm(courier.name)}</b>
                    <span className="text-caption text-subtle">
                      {courier.courier ? nm(courier.courier.vehicle) : ''} · <bdi className="num">{courier.courier?.plate}</bdi>
                    </span>
                  </span>
                  {o.status === 'out' && (
                    <a href={`tel:+${BRAND.phone}`} className="btn-soft h-10 px-4 text-small">
                      <Phone size={15} /> {tx('كلّم المندوب', 'Call courier')}
                    </a>
                  )}
                </div>
              )}
              {o.status === 'new' && (
                <p className="p-3 pt-4 text-small text-muted">{tx('بنخصّص لك مندوب أول ما الطلب يتجهز.', 'A courier is assigned as soon as the order is packed.')}</p>
              )}
              {o.status === 'preparing' && (
                <p className="p-3 pt-4 text-small text-muted">{tx('المجهّز بيختار الخضار والفاكهة بإيده دلوقتي.', 'A picker is hand-selecting your produce right now.')}</p>
              )}
            </div>
          )}
        </div>

        <div className="card h-fit p-5 sm:p-6">
          <h2 className="font-display text-[1.1rem] text-ink">{tx('تفاصيل الطلب', 'Order details')}</h2>
          <ul className="mt-4 space-y-3">
            {o.items.map((it) => {
              const p = store.productById(it.pid);
              const v = p?.variants.find((x) => x.id === it.vid);
              return (
                <li key={`${it.pid}|${it.vid}`} className="flex items-center gap-3">
                  <span className="tile h-11 w-11 shrink-0 rounded-xl">{p && <Img src={p.img} alt="" />}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-small font-medium text-ink">{p ? nm(p.name) : it.pid}</b>
                    <span className="text-caption text-subtle">
                      {v ? nm(v.label) : ''} × <bdi className="num">{it.qty}</bdi>
                    </span>
                  </span>
                  <span className="num text-small text-ink">{money(it.price * it.qty)}</span>
                </li>
              );
            })}
          </ul>
          <div className="dash my-5" />
          <dl className="space-y-2 text-small">
            <div className="flex justify-between"><dt className="text-muted">{tx('المجموع', 'Subtotal')}</dt><dd className="num text-ink">{money(o.subtotal)}</dd></div>
            {o.discount > 0 && (
              <div className="flex justify-between"><dt className="text-muted">{tx('كوبون', 'Coupon')} <Iso className="text-caption">{o.coupon}</Iso></dt><dd className="num text-promo-ink">−{money(o.discount)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-muted">{tx('التوصيل', 'Delivery')}</dt><dd className={cn('num', o.delivery ? 'text-ink' : 'text-ok')}>{o.delivery ? money(o.delivery) : tx('مجاني', 'Free')}</dd></div>
            <div className="flex justify-between border-t border-line pt-2.5 text-body"><dt className="font-semibold text-ink">{tx('الإجمالي', 'Total')}</dt><dd className="num font-bold text-ink">{money(o.total)}</dd></div>
          </dl>
          <div className="mt-5 space-y-3 rounded-xl bg-raised p-4 text-small">
            <p className="flex justify-between gap-3"><span className="text-muted">{tx('الدفع', 'Payment')}</span><span className="text-end font-medium text-ink">{payText}{o.pay.last4 ? <> ·<bdi className="ltr num"> •••• {o.pay.last4}</bdi></> : null} · <span className={o.pay.status === 'paid' ? 'text-ok' : 'text-muted'}>{payState}</span></span></p>
            <p className="flex justify-between gap-3"><span className="shrink-0 text-muted">{tx('العنوان', 'Address')}</span><span className="text-end text-ink">{zone ? `${nm(zone.name)} — ` : ''}{addressLine(o.address, lang)}</span></p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {o.status === 'delivered' && (
              <button
                type="button"
                onClick={() => {
                  const n = store.reorder(o.id);
                  toast(n ? tx('رجّعنا الطلب للسلة', 'Added back to your basket') : tx('المنتجات دي مش متاحة دلوقتي', 'These items aren’t available now'));
                }}
                className="btn-brand h-10 px-4 text-small"
              >
                <RotateCcw size={15} /> {tx('اطلبه تاني', 'Reorder')}
              </button>
            )}
            {o.status === 'new' && (
              <button type="button" onClick={() => setCancelAsk(true)} className="btn-line h-10 px-4 text-small text-alert">
                {tx('الغِ الطلب', 'Cancel order')}
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={cancelAsk}
        onClose={() => setCancelAsk(false)}
        title={tx('تلغي الطلب؟', 'Cancel this order?')}
        width={440}
        footer={
          <div className="flex gap-2">
            <button type="button" onClick={() => setCancelAsk(false)} className="btn-line h-11 flex-1 text-small">{tx('لأ، خليه', 'Keep it')}</button>
            <button
              type="button"
              onClick={() => {
                store.setOrderStatus(o.id, 'cancelled');
                setCancelAsk(false);
                toast(tx('الطلب اتلغى', 'Order cancelled'));
              }}
              className="btn h-11 flex-1 bg-alert text-small text-white"
            >
              {tx('أيوه، الغيه', 'Yes, cancel')}
            </button>
          </div>
        }
      >
        <p className="text-small text-muted">{tx('لسه ما بدأناش نجهّزه، فتقدر تلغيه من غير أي مصاريف.', 'We haven’t started packing, so you can cancel at no cost.')}</p>
      </Modal>
    </div>
  );
}
