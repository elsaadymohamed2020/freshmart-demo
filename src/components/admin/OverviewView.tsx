'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, PackageX, Smartphone, Zap } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import { cumShare, history, productSales, today } from '@/lib/history';
import { slotLabel, slotState } from '@/lib/delivery';
import { isLive } from '@/lib/pricing';
import { isoDay, startOfDay, cn } from '@/lib/utils';
import { Badge, Countdown, Img, Iso } from '@/components/ui/kit';
import { Bars, Meter, Spark } from './charts';
import OrderSheet from './OrderSheet';
import { useOrderName } from './OrdersView';
import { Card, Guard, Kpi, OrderPill, PageHead, Table, td, th, useAgo, useOrderText } from './ui';

export default function OverviewView() {
  const { tx, nm, money, num, lang, locale, clock } = useLang();
  const store = useStore();
  const ago = useAgo();
  const text = useOrderText();
  const name = useOrderName();
  const [open, setOpen] = useState<string | null>(null);

  const past = useMemo(() => history(29, store.now), [store.now]);
  const t = today(store.s.orders ?? [], store.now);
  const y = past[past.length - 1];
  const minute = Math.round((store.now - startOfDay(store.now)) / 60000);
  const share = cumShare(minute) || 1;
  const yRev = y ? y.revenue * share : 0;
  const yOrders = y ? y.orders * share : 0;
  const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);

  const last14 = past.slice(-13);
  const bars = [
    ...last14.map((d) => ({ key: d.iso, label: new Date(d.t).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }), axis: String(new Date(d.t).getDate()), value: d.revenue, tip: <span className="block opacity-70">{num(d.orders)} {tx('طلب', 'orders')}</span> })),
    { key: 'today', label: tx('النهاردة', 'Today'), axis: tx('النهاردة', 'Today'), value: t.revenue, partial: true, tip: <span className="block opacity-70">{tx('لحد دلوقتي', 'so far')}</span> },
  ];

  const pipeline = (['new', 'preparing', 'out'] as const).map((s) => ({ s, list: (store.s.orders ?? []).filter((o) => o.status === s) }));
  const oldestNew = pipeline[0].list.reduce((m, o) => Math.min(m, o.createdAt), Infinity);
  const awaiting = (store.s.orders ?? []).filter((o) => o.pay.status === 'awaiting' && o.status !== 'cancelled');
  const recent = [...(store.s.orders ?? [])].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
  const sales = useMemo(() => productSales(past.slice(-7), store.s.products ?? []), [past, store.s.products]);
  const top = [...sales.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);
  const day = isoDay(store.now);
  const live = (store.s.flash ?? []).filter((f) => isLive(f, store.now));

  return (
    <Guard m="overview">
      <PageHead
        title={tx('نظرة عامة', 'Overview')}
        sub={tx(`النهاردة لحد الساعة ${clock(store.now)}`, `Today up to ${clock(store.now)}`)}
        actions={
          <Link href="/admin/orders" className="btn-brand h-10 px-4 text-small">
            {tx('افتح الطلبات', 'Open orders')} <ArrowLeft size={15} className="ltr:-scale-x-100" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tx('مبيعات النهاردة', 'Sales today')} value={money(t.revenue)} delta={pct(t.revenue, yRev)} foot={tx('عن نفس الوقت امبارح', 'vs this time yesterday')}>
          <Spark values={[...last14.map((d) => d.revenue)]} />
        </Kpi>
        <Kpi label={tx('طلبات النهاردة', 'Orders today')} value={num(t.orders)} delta={pct(t.orders, yOrders)} foot={tx('عن نفس الوقت امبارح', 'vs this time yesterday')}>
          <Spark values={last14.map((d) => d.orders)} />
        </Kpi>
        <Kpi label={tx('متوسط السلة', 'Average basket')} value={money(t.avg)} delta={y ? pct(t.avg, y.revenue / y.orders) : null} foot={tx('عن امبارح', 'vs yesterday')} />
        <Kpi
          label={tx('محتاج انتباهك', 'Needs attention')}
          value={num(pipeline[0].list.length + store.lowStock.length + awaiting.length)}
          foot={
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              <span><bdi className="num font-semibold text-ink">{pipeline[0].list.length}</bdi> {tx('طلب جديد', 'new')}</span>
              <span><bdi className="num font-semibold text-alert">{store.lowStock.length}</bdi> {tx('مخزون قليل', 'low stock')}</span>
              <span><bdi className="num font-semibold text-ink">{awaiting.length}</bdi> InstaPay</span>
            </span>
          }
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={tx('المبيعات آخر ١٤ يوم', 'Sales, last 14 days')} sub={tx('عمود النهاردة لسه بيكمل', 'Today’s bar is still filling')}>
          <Bars data={bars} format={money} height={230} />
        </Card>
        <Card title={tx('الطلبات الشغالة', 'Live pipeline')} sub={Number.isFinite(oldestNew) ? tx(`أقدم طلب جديد مستني ${ago(oldestNew, store.now).replace('من ', '')}`, `Oldest new order waiting ${ago(oldestNew, store.now).replace(' ago', '')}`) : tx('مفيش طلبات مستنية', 'Nothing waiting')}>
          <ul className="space-y-4">
            {pipeline.map(({ s, list }) => (
              <li key={s}>
                <Link href="/admin/orders" className="group block">
                  <div className="flex items-baseline justify-between">
                    <span className="text-body font-medium text-ink">{text(s)}</span>
                    <span className="num font-display text-[1.4rem] text-ink">{list.length}</span>
                  </div>
                  <div className="mt-1.5 flex gap-1">
                    {list.slice(0, 14).map((o) => (
                      <span key={o.id} className={cn('h-2 flex-1 rounded-full', store.newOrderIds.includes(o.id) ? 'bg-info' : 'bg-brand/70')} />
                    ))}
                    {!list.length && <span className="h-2 flex-1 rounded-full bg-raised" />}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 border-t border-line pt-4">
            <h3 className="mb-3 text-small font-semibold text-ink">{tx('سعة مواعيد النهاردة', 'Today’s slot capacity')}</h3>
            <ul className="space-y-2.5">
              {(store.s.slots ?? []).filter((s) => s.active).map((s) => {
                const used = store.s.slotLoad[`${day}|${s.id}`] ?? 0;
                const st = slotState(store.s, day, s, store.now).state;
                return (
                  <li key={s.id} className={cn('grid grid-cols-[84px_1fr_48px] items-center gap-3 text-caption', st === 'passed' && 'opacity-45')}>
                    <bdi className="num text-muted">{slotLabel(s, lang)}</bdi>
                    <Meter value={used} max={s.capacity} />
                    <span className="num text-end text-muted">{used}/{s.capacity}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card title={tx('مخزون قرّب يخلص', 'Running low')} action={<Link href="/admin/inventory?low=1" className="text-small font-semibold text-brand hover:underline">{tx('المخزون', 'Inventory')}</Link>}>
          {store.lowStock.length ? (
            <ul className="space-y-3">
              {store.lowStock.slice(0, 5).map(({ p, v }) => (
                <li key={v.sku} className="flex items-center gap-3">
                  <span className="tile h-10 w-10 shrink-0 rounded-lg"><Img src={p.img} alt="" /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-small font-medium text-ink">{nm(p.name)}</b>
                    <span className="text-caption text-subtle">{nm(v.label)} · {tx('الحد الأدنى', 'min')} <bdi className="num">{v.min}</bdi></span>
                  </span>
                  <Badge tone="alert" className="text-caption"><PackageX size={12} /> <bdi className="num">{v.stock}</bdi></Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-small text-muted">{tx('كل الأصناف فوق الحد الأدنى.', 'Everything is above its minimum.')}</p>
          )}
        </Card>
        <Card title={tx('تحويلات InstaPay مستنية', 'InstaPay to confirm')} action={<Smartphone size={18} className="text-subtle" />}>
          {awaiting.length ? (
            <ul className="space-y-2.5">
              {awaiting.slice(0, 5).map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => setOpen(o.id)} className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-start hover:bg-raised">
                    <span className="min-w-0">
                      <b className="block text-small font-semibold text-ink"><Iso>{o.id}</Iso></b>
                      <span className="block truncate text-caption text-subtle">{name(o)} · {ago(o.createdAt, store.now)}</span>
                    </span>
                    <b className="num text-small text-ink">{money(o.total)}</b>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-small text-muted">{tx('مفيش تحويلات مستنية.', 'No transfers waiting.')}</p>
          )}
        </Card>
        <Card title={tx('الأكثر مبيعاً — ٧ أيام', 'Top sellers — 7 days')}>
          <ol className="space-y-3">
            {top.map(([pid, x], i) => {
              const p = store.productById(pid);
              if (!p) return null;
              return (
                <li key={pid} className="flex items-center gap-3">
                  <span className="num w-4 text-caption font-semibold text-subtle">{i + 1}</span>
                  <span className="tile h-10 w-10 shrink-0 rounded-lg"><Img src={p.img} alt="" /></span>
                  <span className="min-w-0 flex-1 truncate text-small font-medium text-ink">{nm(p.name)}</span>
                  <span className="num text-small text-muted">{money(x.revenue)}</span>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>

      {live.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-promo-soft px-5 py-4">
          <span className="flex items-center gap-2.5 text-small font-semibold text-promo-ink">
            <Zap size={16} className="fill-current" />
            {live.map((f) => `${nm(f.title)} (-${f.percent}%)`).join(' · ')}
          </span>
          <span className="flex items-center gap-2 text-caption text-promo-ink">
            <Clock size={13} /> {tx('بيخلص بعد', 'Ends in')} <Countdown compact to={Math.min(...live.map((f) => f.endsAt))} className="font-semibold" />
            <Link href="/admin/promotions" className="ms-2 font-semibold underline">{tx('العروض', 'Promotions')}</Link>
          </span>
        </div>
      )}

      <Card className="mt-5" title={tx('آخر الطلبات', 'Latest orders')} body="p-0 sm:p-0" action={<Link href="/admin/orders?" className="text-small font-semibold text-brand hover:underline">{tx('الكل', 'All')}</Link>}>
        <Table
          className="mt-3"
          head={
            <>
              <th className={th}>{tx('الطلب', 'Order')}</th>
              <th className={th}>{tx('العميل', 'Customer')}</th>
              <th className={th}>{tx('الوقت', 'Time')}</th>
              <th className={th}>{tx('الحالة', 'Status')}</th>
              <th className={cn(th, 'text-end')}>{tx('الإجمالي', 'Total')}</th>
            </>
          }
        >
          {recent.map((o) => (
            <tr key={o.id} onClick={() => setOpen(o.id)} className="cursor-pointer hover:bg-canvas">
              <td className={cn(td, 'font-semibold')}><Iso>{o.id}</Iso></td>
              <td className={td}>{name(o)}</td>
              <td className={cn(td, 'text-muted')}>{ago(o.createdAt, store.now)}</td>
              <td className={td}><OrderPill s={o.status} fresh={store.newOrderIds.includes(o.id)} /></td>
              <td className={cn(td, 'num text-end font-semibold')}>{money(o.total)}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <OrderSheet id={open} onClose={() => setOpen(null)} />
    </Guard>
  );
}
