'use client';

import { useMemo, useState } from 'react';
import { MapPin, Phone, Search } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Customer } from '@/store/types';
import { customerStats } from '@/lib/pricing';
import { Badge, Drawer, Iso, Segmented, type Tone } from '@/components/ui/kit';
import { Guard, Initial, Kpi, OrderPill, PageHead, Table, td, th, useAgo } from './ui';
import { DAY, cn } from '@/lib/utils';

type Seg = 'all' | 'vip' | 'new' | 'risk' | 'b2b';

export default function CustomersView() {
  const { tx, nm, money, num, dayLabel } = useLang();
  const store = useStore();
  const ago = useAgo();
  const [seg, setSeg] = useState<Seg>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      (store.s.customers ?? []).map((c) => {
        const st = customerStats(c, store.s.orders);
        const risk = !!st.last && store.now - st.last > 30 * DAY && st.orders > 2;
        const isNew = store.now - c.joinedAt < 10 * DAY;
        return { c, st, risk, isNew, vip: !!c.tags?.includes('vip') || st.spent > 9000, b2b: !!c.tags?.includes('b2b') };
      }),
    [store.s.customers, store.s.orders, store.now],
  );
  const n = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => (seg === 'all' ? true : seg === 'vip' ? r.vip : seg === 'new' ? r.isNew : seg === 'risk' ? r.risk : r.b2b))
    .filter((r) => !n || `${r.c.name.ar} ${r.c.name.en} ${r.c.phone}`.toLowerCase().includes(n))
    .sort((a, b) => b.st.spent - a.st.spent);
  const sel = rows.find((r) => r.c.id === open);
  const tags = (r: (typeof rows)[number]) => {
    const t: { tone: Tone; label: string }[] = [];
    if (r.b2b) t.push({ tone: 'info', label: tx('شركة', 'Business') });
    else if (r.vip) t.push({ tone: 'ok', label: 'VIP' });
    if (r.isNew) t.push({ tone: 'info', label: tx('جديد', 'New') });
    if (r.risk) t.push({ tone: 'alert', label: tx('غايب', 'Lapsing') });
    return t;
  };
  const total = rows.reduce((a, r) => a + r.st.spent, 0);
  const orders = rows.reduce((a, r) => a + r.st.orders, 0);

  return (
    <Guard m="customers">
      <PageHead title={tx('العملاء', 'Customers')} sub={<><bdi className="num">{rows.length}</bdi> {tx('عميل مسجّل', 'registered customers')}</>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tx('متوسط إنفاق العميل', 'Average spend per customer')} value={money(total / Math.max(rows.length, 1))} />
        <Kpi label={tx('متوسط الطلبات للعميل', 'Orders per customer')} value={num(orders / Math.max(rows.length, 1), 1)} />
        <Kpi label="VIP" value={rows.filter((r) => r.vip && !r.b2b).length} foot={tx('صرفوا أكتر من 9,000 ج.م', 'spent over EGP 9,000')} />
        <Kpi label={tx('غايبين أكتر من شهر', 'Away 30+ days')} value={<span className="text-alert">{rows.filter((r) => r.risk).length}</span>} foot={tx('ابعتلهم كوبون يرجّعهم', 'send them a win-back coupon')} />
      </div>

      <div className="my-5 flex flex-wrap items-center gap-3">
        <Segmented
          id="seg"
          size="sm"
          value={seg}
          onChange={setSeg}
          options={[
            { value: 'all', label: tx('الكل', 'All') },
            { value: 'vip', label: 'VIP' },
            { value: 'new', label: tx('جداد', 'New') },
            { value: 'risk', label: tx('غايبين', 'Lapsing') },
            { value: 'b2b', label: tx('شركات', 'Business') },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search size={15} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('اسم أو موبايل…', 'Name or phone…')} className="field h-10 ps-10 text-small" />
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface">
        <Table
          head={
            <>
              <th className={th}>{tx('العميل', 'Customer')}</th>
              <th className={th}>{tx('المنطقة', 'Area')}</th>
              <th className={th}>{tx('الطلبات', 'Orders')}</th>
              <th className={th}>{tx('إجمالي الإنفاق', 'Total spend')}</th>
              <th className={th}>{tx('آخر طلب', 'Last order')}</th>
              <th className={th}>{tx('تصنيف', 'Segment')}</th>
            </>
          }
        >
          {shown.map((r) => {
            const z = store.zoneById(r.c.zone);
            return (
              <tr key={r.c.id} onClick={() => setOpen(r.c.id)} className="cursor-pointer hover:bg-canvas">
                <td className={td}>
                  <span className="flex items-center gap-3">
                    <Initial name={nm(r.c.name)} />
                    <span>
                      <b className="block font-semibold">{nm(r.c.name)}</b>
                      <bdi className="ltr num text-caption text-subtle">{r.c.phone}</bdi>
                    </span>
                  </span>
                </td>
                <td className={cn(td, 'text-muted')}>{z ? nm(z.name) : ''}</td>
                <td className={cn(td, 'num')}>{r.st.orders}</td>
                <td className={cn(td, 'num font-semibold')}>{money(r.st.spent)}</td>
                <td className={cn(td, r.risk ? 'text-alert' : 'text-muted')}>{r.st.last ? ago(r.st.last, store.now) : '—'}</td>
                <td className={td}>
                  <span className="flex flex-wrap gap-1">{tags(r).map((t) => <Badge key={t.label} tone={t.tone}>{t.label}</Badge>)}</span>
                </td>
              </tr>
            );
          })}
        </Table>
      </div>

      <Drawer open={!!sel} onClose={() => setOpen(null)} title={sel ? nm(sel.c.name) : ''} width={480}>
        {sel && <CustomerDetail c={sel.c} stats={sel.st} tags={tags(sel)} />}
      </Drawer>
    </Guard>
  );

  function CustomerDetail({ c, stats, tags: t }: { c: Customer; stats: ReturnType<typeof customerStats>; tags: { tone: Tone; label: string }[] }) {
    const z = store.zoneById(c.zone);
    const recent = store.s.orders.filter((o) => o.customerId === c.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
    return (
      <div className="space-y-5 p-5">
        <div className="flex flex-wrap gap-1.5">{t.map((x) => <Badge key={x.label} tone={x.tone}>{x.label}</Badge>)}</div>
        <div className="space-y-2 text-small">
          <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-ink hover:underline"><Phone size={14} className="text-subtle" /> <bdi className="ltr num">{c.phone}</bdi></a>
          <p className="flex items-center gap-2 text-ink"><MapPin size={14} className="text-subtle" /> {z ? nm(z.name) : ''}</p>
          <p className="text-caption text-subtle">{tx('معانا من', 'Customer since')} {dayLabel(c.joinedAt)}</p>
        </div>
        <dl className="grid grid-cols-3 gap-2 rounded-2xl bg-raised p-4 text-center">
          <div><dd className="num font-display text-[1.2rem] text-ink">{stats.orders}</dd><dt className="text-caption text-subtle">{tx('طلب', 'orders')}</dt></div>
          <div><dd className="num font-display text-[1.2rem] text-ink">{money(stats.spent)}</dd><dt className="text-caption text-subtle">{tx('إنفاق', 'spent')}</dt></div>
          <div><dd className="num font-display text-[1.2rem] text-ink">{money(stats.avg)}</dd><dt className="text-caption text-subtle">{tx('متوسط', 'average')}</dt></div>
        </dl>
        <div>
          <h3 className="mb-2.5 text-small font-semibold text-ink">{tx('آخر الطلبات', 'Recent orders')}</h3>
          {recent.length ? (
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {recent.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3 text-small">
                  <span>
                    <b className="block font-semibold"><Iso>{o.id}</Iso></b>
                    <span className="text-caption text-subtle">{dayLabel(o.createdAt)}</span>
                  </span>
                  <OrderPill s={o.status} />
                  <b className="num">{money(o.total)}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-small text-muted">{tx('الطلبات القديمة متسجّلة في الإحصائيات بس.', 'Older orders are only counted in the totals.')}</p>
          )}
        </div>
      </div>
    );
  }
}
