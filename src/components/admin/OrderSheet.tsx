'use client';

import { useEffect } from 'react';
import { Banknote, Check, ClipboardList, Home, MapPin, Package, Phone, Truck, X } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Order, OrderStatus } from '@/store/types';
import { addressLine, etaWindow, slotLabel } from '@/lib/delivery';
import { Badge, Drawer, Img, Iso } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { OrderPill, PAY_TONE, useCan, useOrderText, usePayText } from './ui';
import { cn } from '@/lib/utils';

export const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { new: 'preparing', preparing: 'out', out: 'delivered' };

export function useNextLabel() {
  const { tx } = useLang();
  return (s: OrderStatus) =>
    ({ new: tx('ابدأ التجهيز', 'Start preparing'), preparing: tx('سلّم للمندوب', 'Hand to courier'), out: tx('اتسلّم للعميل', 'Mark delivered') })[s as 'new'] ?? '';
}

/** Moves an order one step and announces it. Shared by the board, the list and the sheet. */
export function useAdvance() {
  const { tx } = useLang();
  const store = useStore();
  const toast = useToast();
  const text = useOrderText();
  return (o: Order, courier?: string) => {
    const next = NEXT[o.status];
    if (!next) return;
    store.setOrderStatus(o.id, next, courier);
    toast(tx(`${o.id} ← ${text(next)}`, `${o.id} → ${text(next)}`), { sub: next === 'out' ? tx('العميل بيشوف المندوب على الخريطة دلوقتي', 'The customer now sees the courier on the map') : undefined });
  };
}

export default function OrderSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { tx, nm, money, lang, clock, dayLabel } = useLang();
  const store = useStore();
  const toast = useToast();
  const text = useOrderText();
  const pay = usePayText();
  const nextLabel = useNextLabel();
  const advance = useAdvance();
  const { edit } = useCan('orders');
  const o = id ? store.orderById(id) : undefined;

  useEffect(() => {
    if (o && store.newOrderIds.includes(o.id)) store.markOrdersSeen([o.id]);
  }, [o?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const couriers = store.s.staff?.filter((x) => x.courier && x.active) ?? [];
  const zone = o ? store.zoneById(o.address.zone) : undefined;
  const cust = o ? store.customerById(o.customerId) : undefined;
  const slot = o ? store.slotById(o.slot) : undefined;
  const flow: OrderStatus[] = ['new', 'preparing', 'out', 'delivered'];
  const icons = [ClipboardList, Package, Truck, Home];

  return (
    <Drawer
      open={!!o}
      onClose={onClose}
      width={540}
      title={
        o && (
          <span className="flex items-center gap-2.5">
            <Iso>{o.id}</Iso> <OrderPill s={o.status} />
          </span>
        )
      }
      footer={
        o &&
        edit &&
        o.status !== 'delivered' &&
        o.status !== 'cancelled' && (
          <div className="flex gap-2">
            <button type="button" onClick={() => advance(o)} className="btn-brand h-12 flex-1 text-body">
              <Check size={17} /> {nextLabel(o.status)}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(tx('تلغي الطلب ده؟ الكمية هترجع للمخزون.', 'Cancel this order? Stock will be returned.'))) {
                  store.setOrderStatus(o.id, 'cancelled');
                  toast(tx(`${o.id} اتلغى`, `${o.id} cancelled`));
                }
              }}
              className="btn-line h-12 px-4 text-small text-alert"
            >
              <X size={16} /> {tx('إلغاء', 'Cancel')}
            </button>
          </div>
        )
      }
    >
      {o && (
        <div className="space-y-6 p-5">
          <ol className="grid grid-cols-4 gap-2">
            {flow.map((s, i) => {
              const at = o.timeline.find((t) => t.s === s)?.at;
              const done = o.status !== 'cancelled' && flow.indexOf(o.status) >= i;
              const Icon = icons[i];
              return (
                <li key={s} className="flex flex-col items-center text-center">
                  <span className={cn('flex h-9 w-9 items-center justify-center rounded-full', done ? 'bg-brand text-brand-ink' : 'bg-raised text-subtle')}>
                    <Icon size={15} />
                  </span>
                  <span className={cn('mt-1.5 text-caption font-semibold leading-tight', done ? 'text-ink' : 'text-subtle')}>{text(s)}</span>
                  <span className="num text-micro text-subtle">{at ? <bdi className="ltr">{clock(at)}</bdi> : '—'}</span>
                </li>
              );
            })}
          </ol>

          <section className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <b className="block text-body font-semibold text-ink">{cust && !o.user ? nm(cust.name) : o.name}</b>
                <a href={`tel:${o.phone}`} className="mt-0.5 inline-flex items-center gap-1.5 text-small text-muted hover:text-ink">
                  <Phone size={13} /> <bdi className="ltr num">{o.phone}</bdi>
                </a>
              </div>
              {cust?.tags?.includes('vip') && <Badge tone="ok">VIP</Badge>}
            </div>
            <p className="mt-3 flex gap-2 text-small leading-relaxed text-ink">
              <MapPin size={15} className="mt-1 shrink-0 text-subtle" />
              <span>
                <b className="font-semibold">{zone ? nm(zone.name) : ''}</b> — {addressLine(o.address, lang)}
              </span>
            </p>
            {o.address.notes && <p className="mt-2 rounded-lg bg-raised px-3 py-2 text-caption text-muted">“{o.address.notes}”</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-small">
              <span className="text-subtle">{tx('الميعاد', 'Slot')}:</span>
              {o.slot === 'express' ? (
                <b className="font-semibold text-ink">
                  {tx('سريع', 'Express')} · <bdi className="ltr num">{(() => { const [a, b] = etaWindow(o, zone, store.s.slots); return `${clock(a)} – ${clock(b)}`; })()}</bdi>
                </b>
              ) : (
                <b className="font-semibold text-ink">
                  {dayLabel(new Date(`${o.day}T12:00:00`).getTime())} <bdi className="ltr num">{slot ? slotLabel(slot, lang) : ''}</bdi>
                </b>
              )}
            </div>
          </section>

          {(o.status === 'preparing' || o.status === 'out' || o.status === 'delivered') && (
            <section>
              <label className="label">{tx('المندوب', 'Courier')}</label>
              <select
                value={o.courier ?? ''}
                disabled={!edit || o.status === 'delivered'}
                onChange={(e) => {
                  if (o.status === 'preparing') return;
                  store.assignCourier(o.id, e.target.value);
                }}
                className="field"
              >
                <option value="">{tx('هيتحدد أوتوماتيك وقت التسليم', 'Auto-assigned at hand-off')}</option>
                {couriers.map((c) => {
                  const busy = store.s.orders.filter((x) => x.status === 'out' && x.courier === c.id).length;
                  return (
                    <option key={c.id} value={c.id}>
                      {nm(c.name)} · {c.courier ? nm(c.courier.vehicle) : ''} · {tx(`${busy} طلب معاه`, `${busy} on route`)}
                    </option>
                  );
                })}
              </select>
              {o.status === 'preparing' && edit && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {couriers.map((c) => (
                    <button key={c.id} type="button" onClick={() => advance(o, c.id)} className="btn-line h-9 px-3 text-caption">
                      <Truck size={13} /> {tx(`سلّم لـ${nm(c.name).split(' ')[0]}`, `Hand to ${nm(c.name).split(' ')[0]}`)}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          <section>
            <h3 className="mb-3 text-small font-semibold text-ink">
              {tx('المنتجات', 'Items')} <span className="num font-normal text-subtle">({o.items.reduce((a, i) => a + i.qty, 0)})</span>
            </h3>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {o.items.map((it) => {
                const p = store.productById(it.pid);
                const v = p?.variants.find((x) => x.id === it.vid);
                return (
                  <li key={`${it.pid}|${it.vid}`} className="flex items-center gap-3 px-4 py-3">
                    <span className="tile h-11 w-11 shrink-0 rounded-lg">{p && <Img src={p.img} alt="" />}</span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-small font-medium text-ink">{p ? nm(p.name) : it.pid}</b>
                      <span className="text-caption text-subtle">
                        {v ? nm(v.label) : ''} · <Iso className="text-micro">{v?.sku}</Iso>
                      </span>
                    </span>
                    <span className="num text-small text-muted">×{it.qty}</span>
                    <span className="num w-20 text-end text-small font-medium text-ink">{money(it.price * it.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 space-y-1.5 px-1 text-small">
              <div className="flex justify-between"><dt className="text-muted">{tx('المجموع', 'Subtotal')}</dt><dd className="num">{money(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">{tx('كوبون', 'Coupon')} <Iso className="text-caption">{o.coupon}</Iso></dt><dd className="num text-promo-ink">−{money(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">{tx('التوصيل', 'Delivery')}</dt><dd className="num">{o.delivery ? money(o.delivery) : tx('مجاني', 'Free')}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-body"><dt className="font-semibold">{tx('الإجمالي', 'Total')}</dt><dd className="num font-bold">{money(o.total)}</dd></div>
            </dl>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-raised px-4 py-3.5">
            <span className="flex items-center gap-2.5 text-small">
              <Banknote size={17} className="text-muted" />
              <b className="font-semibold text-ink">{pay.method(o.pay.method)}</b>
              {o.pay.last4 && <bdi className="ltr num text-muted">•••• {o.pay.last4}</bdi>}
              {o.pay.ref && <Iso className="text-caption text-muted">{o.pay.ref}</Iso>}
            </span>
            <span className="flex items-center gap-2">
              <Badge tone={PAY_TONE[o.pay.status]} className="text-caption">{pay.status(o.pay.status)}</Badge>
              {o.pay.status === 'awaiting' && edit && (
                <button
                  type="button"
                  onClick={() => {
                    store.setPayStatus(o.id, 'paid');
                    toast(tx('التحويل اتأكد', 'Transfer confirmed'));
                  }}
                  className="btn-ink h-8 px-3 text-caption"
                >
                  {tx('أكّد التحويل', 'Confirm')}
                </button>
              )}
            </span>
          </section>
          <p className="text-caption text-subtle">
            {tx('اتعمل', 'Placed')} {dayLabel(o.createdAt)} <bdi className="ltr num">{clock(o.createdAt)}</bdi> · {o.user ? tx('من المتجر (المتصفح ده)', 'From the store (this browser)') : tx('من المتجر', 'From the store')}
          </p>
        </div>
      )}
    </Drawer>
  );
}
