'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Columns3, List, Search, Zap } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Order, OrderStatus } from '@/store/types';
import { slotLabel } from '@/lib/delivery';
import { DAY, startOfDay, cn } from '@/lib/utils';
import { Badge, Empty, Iso, Segmented } from '@/components/ui/kit';
import OrderSheet, { NEXT, useAdvance, useNextLabel } from './OrderSheet';
import { Guard, ORDER_TONE, OrderPill, PageHead, Table, td, th, useAgo, useCan, useOrderText, usePayText } from './ui';

export function useOrderName() {
  const { nm } = useLang();
  const store = useStore();
  return (o: Order) => {
    const c = store.customerById(o.customerId);
    return c && !o.user ? nm(c.name) : o.name;
  };
}

function SlotText({ o }: { o: Order }) {
  const { tx, lang, dayLabel } = useLang();
  const store = useStore();
  if (o.slot === 'express') return <span className="inline-flex items-center gap-1 font-medium text-ink"><Zap size={12} /> {tx('سريع', 'Express')}</span>;
  const s = store.slotById(o.slot);
  const d = new Date(`${o.day}T12:00:00`).getTime();
  return (
    <span>
      {startOfDay(d) === startOfDay(store.now) ? '' : `${dayLabel(d)} `}
      <bdi className="ltr num">{s ? slotLabel(s, lang) : ''}</bdi>
    </span>
  );
}

function BoardCard({ o, onOpen }: { o: Order; onOpen: () => void }) {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const ago = useAgo();
  const name = useOrderName();
  const advance = useAdvance();
  const nextLabel = useNextLabel();
  const pay = usePayText();
  const { edit } = useCan('orders');
  const zone = store.zoneById(o.address.zone);
  const fresh = store.newOrderIds.includes(o.id);
  const count = o.items.reduce((a, i) => a + i.qty, 0);
  return (
    <motion.li layout layoutId={`card-${o.id}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3 }}>
      <div className={cn('rounded-2xl border bg-surface p-4 transition-shadow hover:shadow-card', fresh ? 'border-info/50 shadow-[0_0_0_1px_rgb(var(--info)/0.35)]' : 'border-line')}>
        <button type="button" onClick={onOpen} className="block w-full text-start">
          <div className="flex items-center justify-between gap-2">
            <b className="flex items-center gap-2 text-small font-semibold text-ink">
              {fresh && <span className="live-dot text-info" />}
              <Iso>{o.id}</Iso>
            </b>
            <span className="text-caption text-subtle">{ago(o.createdAt, store.now)}</span>
          </div>
          <p className="mt-2 truncate text-body font-medium text-ink">{name(o)}</p>
          <p className="mt-0.5 truncate text-small text-muted">
            {zone ? nm(zone.name) : ''} · <SlotText o={o} />
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 text-small">
            <span className="text-muted">
              <bdi className="num">{count}</bdi> {tx('منتج', 'items')} · {pay.method(o.pay.method)}
              {o.pay.status === 'awaiting' && <Badge tone="alert" className="ms-1.5">{tx('تحويل', 'Transfer')}</Badge>}
            </span>
            <b className="num font-semibold text-ink">{money(o.total)}</b>
          </div>
        </button>
        {edit && NEXT[o.status] && (
          <button type="button" onClick={() => advance(o)} className={cn('mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-small font-semibold transition-colors', o.status === 'new' ? 'bg-brand text-brand-ink hover:bg-brand-deep' : 'bg-raised text-ink hover:bg-line')}>
            {nextLabel(o.status)} <ArrowLeft size={14} className="ltr:-scale-x-100" />
          </button>
        )}
      </div>
    </motion.li>
  );
}

export default function OrdersView() {
  const { tx, nm, money, clock, dayLabel } = useLang();
  const store = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const text = useOrderText();
  const name = useOrderName();
  const pay = usePayText();
  const [view, setView] = useState<'board' | 'list'>('board');
  const [range, setRange] = useState<'today' | 'week' | 'all'>('today');
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const [q, setQ] = useState('');
  const open = params.get('o');

  useEffect(() => {
    if (window.matchMedia('(max-width: 767px)').matches) setView('list');
  }, []);

  const setOpen = (id: string | null) => router.replace(id ? `${pathname}?o=${id}` : pathname, { scroll: false });

  const list = useMemo(() => {
    const sod = startOfDay(store.now);
    const from = range === 'today' ? sod : range === 'week' ? sod - 6 * DAY : 0;
    const needle = q.trim().toLowerCase();
    return (store.s.orders ?? [])
      .filter((o) => o.createdAt >= from || (range === 'today' && o.status !== 'delivered' && o.status !== 'cancelled'))
      .filter((o) => !needle || o.id.toLowerCase().includes(needle) || name(o).toLowerCase().includes(needle) || o.phone.includes(needle));
  }, [store.s.orders, store.now, range, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const cols: OrderStatus[] = ['new', 'preparing', 'out', 'delivered'];
  const byStatus = (s: OrderStatus) => {
    const l = list.filter((o) => o.status === s);
    const fresh = (o: Order) => (store.newOrderIds.includes(o.id) ? 0 : 1);
    return s === 'new' || s === 'preparing' ? l.sort((a, b) => fresh(a) - fresh(b) || a.createdAt - b.createdAt) : l.sort((a, b) => b.createdAt - a.createdAt);
  };
  const shown = (status === 'all' ? list : list.filter((o) => o.status === status)).sort((a, b) => b.createdAt - a.createdAt);
  const open3 = list.filter((o) => o.status === 'new' || o.status === 'preparing' || o.status === 'out').length;

  return (
    <Guard m="orders">
      <PageHead
        title={tx('الطلبات', 'Orders')}
        sub={
          <>
            <bdi className="num">{list.length}</bdi> {range === 'today' ? tx('طلب النهاردة', 'orders today') : tx('طلب', 'orders')} · <bdi className="num">{open3}</bdi> {tx('شغالين دلوقتي', 'in progress')}
          </>
        }
        actions={
          <>
            <Segmented id="range" size="sm" value={range} onChange={setRange} options={[{ value: 'today', label: tx('النهاردة', 'Today') }, { value: 'week', label: tx('٧ أيام', '7 days') }, { value: 'all', label: tx('الكل', 'All') }]} />
            <Segmented id="view" size="sm" value={view} onChange={setView} options={[{ value: 'board', label: <span className="flex items-center gap-1.5"><Columns3 size={13} /> {tx('لوحة', 'Board')}</span> }, { value: 'list', label: <span className="flex items-center gap-1.5"><List size={13} /> {tx('قائمة', 'List')}</span> }]} />
          </>
        }
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('رقم الطلب، اسم، موبايل…', 'Order no., name, phone…')} className="field h-10 ps-10 text-small" />
        </div>
        {view === 'list' && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {(['all', ...cols, 'cancelled'] as const).map((s) => (
              <button key={s} type="button" onClick={() => setStatus(s)} className={cn('shrink-0 rounded-full border px-3 py-1.5 text-caption font-medium', status === s ? 'border-ink bg-ink text-surface' : 'border-line text-muted hover:border-ink')}>
                {s === 'all' ? tx('الكل', 'All') : text(s)} <bdi className="num opacity-60">{s === 'all' ? list.length : list.filter((o) => o.status === s).length}</bdi>
              </button>
            ))}
          </div>
        )}
      </div>

      {view === 'board' ? (
        <div className="slim-scroll -mx-4 grid snap-x grid-cols-[repeat(4,minmax(270px,1fr))] gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {cols.map((s) => {
            const items = byStatus(s);
            return (
              <section key={s} className="min-w-0 snap-start rounded-3xl bg-raised/70 p-3">
                <header className="mb-3 flex items-center justify-between px-2 pt-1">
                  <span className="flex items-center gap-2 text-small font-semibold text-ink">
                    <span className={cn('h-2 w-2 rounded-full', ORDER_TONE[s] === 'ok' ? 'bg-ok' : 'bg-info', s === 'new' && 'bg-info')} />
                    {text(s)}
                  </span>
                  <span className="num rounded-full bg-surface px-2 py-0.5 text-caption font-semibold text-muted">{items.length}</span>
                </header>
                <ul className="slim-scroll space-y-2.5 lg:max-h-[calc(100vh-300px)] lg:overflow-y-auto">
                  <AnimatePresence initial={false}>
                    {(s === 'delivered' ? items.slice(0, 12) : items).map((o) => (
                      <BoardCard key={o.id} o={o} onOpen={() => setOpen(o.id)} />
                    ))}
                  </AnimatePresence>
                  {!items.length && <li className="px-2 py-8 text-center text-caption text-subtle">{tx('مفيش طلبات هنا', 'Nothing here')}</li>}
                </ul>
              </section>
            );
          })}
        </div>
      ) : shown.length ? (
        <>
          <div className="hidden rounded-2xl border border-line bg-surface md:block">
            <Table
              head={
                <>
                  <th className={th}>{tx('الطلب', 'Order')}</th>
                  <th className={th}>{tx('العميل', 'Customer')}</th>
                  <th className={th}>{tx('المنطقة والميعاد', 'Zone & slot')}</th>
                  <th className={th}>{tx('الدفع', 'Payment')}</th>
                  <th className={th}>{tx('الحالة', 'Status')}</th>
                  <th className={cn(th, 'text-end')}>{tx('الإجمالي', 'Total')}</th>
                </>
              }
            >
              {shown.map((o) => {
                const z = store.zoneById(o.address.zone);
                return (
                  <tr key={o.id} onClick={() => setOpen(o.id)} className="cursor-pointer transition-colors hover:bg-canvas">
                    <td className={td}>
                      <b className="block font-semibold"><Iso>{o.id}</Iso></b>
                      <span className="text-caption text-subtle">{dayLabel(o.createdAt)} <bdi className="num">{clock(o.createdAt)}</bdi></span>
                    </td>
                    <td className={td}>{name(o)}</td>
                    <td className={td}>
                      {z ? nm(z.name) : ''}
                      <span className="block text-caption text-subtle"><SlotText o={o} /></span>
                    </td>
                    <td className={td}>
                      {pay.method(o.pay.method)}
                      <span className={cn('block text-caption', o.pay.status === 'awaiting' ? 'text-alert' : 'text-subtle')}>{pay.status(o.pay.status)}</span>
                    </td>
                    <td className={td}><OrderPill s={o.status} fresh={store.newOrderIds.includes(o.id)} /></td>
                    <td className={cn(td, 'num text-end font-semibold')}>{money(o.total)}</td>
                  </tr>
                );
              })}
            </Table>
          </div>
          <ul className="space-y-2.5 md:hidden">
            {shown.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => setOpen(o.id)} className="w-full rounded-2xl border border-line bg-surface p-4 text-start">
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-small font-semibold text-ink"><Iso>{o.id}</Iso></b>
                    <OrderPill s={o.status} fresh={store.newOrderIds.includes(o.id)} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-small">
                    <span className="min-w-0 truncate text-ink">{name(o)}</span>
                    <b className="num shrink-0 font-semibold text-ink">{money(o.total)}</b>
                  </div>
                  <p className="mt-0.5 text-caption text-subtle">
                    <bdi className="num">{clock(o.createdAt)}</bdi> · {pay.method(o.pay.method)} · <SlotText o={o} />
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty icon={<List size={22} />} title={tx('مفيش طلبات بالفلتر ده', 'No orders match')} />
      )}

      <OrderSheet id={open} onClose={() => setOpen(null)} />
    </Guard>
  );
}
