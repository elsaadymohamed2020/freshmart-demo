'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { CatId } from '@/store/types';
import { history, productSales } from '@/lib/history';
import { Img, Segmented } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { Bars, HBars, LineArea } from './charts';
import { Card, Guard, Kpi, PageHead, Table, td, th } from './ui';
import { cn } from '@/lib/utils';

type Range = 7 | 30 | 90;

export default function ReportsView() {
  const { tx, nm, money, num, locale } = useLang();
  const store = useStore();
  const toast = useToast();
  const [range, setRange] = useState<Range>(30);
  const all = useMemo(() => history(range * 2, store.now), [range, store.now]);
  const cur = all.slice(-range);
  const prev = all.slice(0, range);
  const sum = (xs: typeof cur, k: 'revenue' | 'orders' | 'newCustomers' | 'cancelled') => xs.reduce((a, d) => a + d[k], 0);
  const rev = sum(cur, 'revenue');
  const ord = sum(cur, 'orders');
  const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : null);
  const cancelRate = (sum(cur, 'cancelled') / Math.max(ord, 1)) * 100;
  const prevCancel = (sum(prev, 'cancelled') / Math.max(sum(prev, 'orders'), 1)) * 100;

  const byCat = (Object.keys(cur[0]?.byCat ?? {}) as CatId[]).map((c) => ({ c, v: cur.reduce((a, d) => a + d.byCat[c], 0) })).sort((a, b) => b.v - a.v);
  const zones = Object.keys(cur[0]?.byZone ?? {}).map((z) => ({ z, v: cur.reduce((a, d) => a + d.byZone[z], 0) })).sort((a, b) => b.v - a.v);
  const pay = (['cod', 'card', 'instapay'] as const).map((m) => ({ m, v: cur.reduce((a, d) => a + d.byPay[m], 0) }));
  const payTotal = pay.reduce((a, p) => a + p.v, 0);
  const hours = Array.from({ length: 24 }, (_, h) => cur.reduce((a, d) => a + d.byHour[h], 0) / Math.max(cur.length, 1));
  const sales = useMemo(() => productSales(cur, store.s.products ?? []), [cur, store.s.products]);
  const top = [...sales.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 10);
  const label = (t: number) => new Date(t).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const payName = { cod: tx('كاش عند الاستلام', 'Cash on delivery'), card: tx('كارت', 'Card'), instapay: 'InstaPay' };

  const exportCsv = () => {
    const head = ['date', 'orders', 'revenue_egp', 'avg_basket_egp', 'new_customers', 'cancelled'];
    const rows = cur.map((d) => [d.iso, d.orders, d.revenue, Math.round(d.revenue / Math.max(d.orders, 1)), d.newCustomers, d.cancelled].join(','));
    const blob = new Blob([`${head.join(',')}\n${rows.join('\n')}\n`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `freshmart-sales-${range}d.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(tx('الملف نزل', 'CSV downloaded'));
  };

  return (
    <Guard m="reports">
      <PageHead
        title={tx('التقارير', 'Reports')}
        sub={tx('أرقام الأيام اللي فاتت، من غير النهاردة.', 'Completed days only; today is on the overview.')}
        actions={
          <>
            <Segmented id="range" size="sm" value={String(range) as '7' | '30' | '90'} onChange={(v) => setRange(+v as Range)} options={[{ value: '7', label: tx('٧ أيام', '7 days') }, { value: '30', label: tx('٣٠ يوم', '30 days') }, { value: '90', label: tx('٩٠ يوم', '90 days') }]} />
            <button type="button" onClick={exportCsv} className="btn-line h-10 px-4 text-small"><Download size={15} /> CSV</button>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tx('المبيعات', 'Sales')} value={money(rev)} delta={pct(rev, sum(prev, 'revenue'))} foot={tx('عن الفترة اللي قبلها', 'vs previous period')} />
        <Kpi label={tx('الطلبات', 'Orders')} value={num(ord)} delta={pct(ord, sum(prev, 'orders'))} foot={tx('عن الفترة اللي قبلها', 'vs previous period')} />
        <Kpi label={tx('متوسط السلة', 'Average basket')} value={money(rev / Math.max(ord, 1))} delta={pct(rev / Math.max(ord, 1), sum(prev, 'revenue') / Math.max(sum(prev, 'orders'), 1))} foot={tx('عن الفترة اللي قبلها', 'vs previous period')} />
        <Kpi
          label={tx('نسبة الإلغاء', 'Cancellation rate')}
          value={<bdi className="ltr">{cancelRate.toFixed(1)}%</bdi>}
          foot={<span>{tx('كانت', 'was')} <bdi className="ltr num">{prevCancel.toFixed(1)}%</bdi> · <bdi className="num">{num(sum(cur, 'newCustomers'))}</bdi> {tx('عميل جديد', 'new customers')}</span>}
        />
      </div>

      <Card className="mt-5" title={tx('المبيعات اليومية', 'Daily sales')} sub={tx(`آخر ${range} يوم`, `Last ${range} days`)}>
        <LineArea data={cur.map((d) => ({ key: d.iso, label: label(d.t), value: d.revenue }))} format={money} height={240} />
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title={tx('المبيعات حسب القسم', 'Sales by aisle')}>
          <HBars rows={byCat.map(({ c, v }) => ({ key: c, label: nm(store.categories.find((x) => x.id === c)?.name ?? { ar: c, en: c }), value: v, sub: <bdi className="ltr">{((v / Math.max(rev, 1)) * 100).toFixed(0)}%</bdi> }))} format={money} />
        </Card>
        <Card title={tx('الطلبات حسب المنطقة', 'Orders by zone')}>
          <HBars rows={zones.map(({ z, v }) => ({ key: z, label: nm(store.zoneById(z)?.name ?? { ar: z, en: z }), value: v }))} format={(v) => num(v)} />
        </Card>
        <Card title={tx('طرق الدفع', 'Payment methods')} sub={tx('عدد الطلبات', 'By number of orders')}>
          <HBars rows={pay.map(({ m, v }) => ({ key: m, label: payName[m], value: v, sub: <bdi className="ltr">{((v / Math.max(payTotal, 1)) * 100).toFixed(0)}%</bdi> }))} format={(v) => num(v)} max={payTotal} />
        </Card>
        <Card title={tx('الطلبات حسب الساعة', 'Orders by hour')} sub={tx('متوسط اليوم', 'Average day')}>
          <Bars data={hours.map((v, h) => ({ key: String(h), label: `${String(h).padStart(2, '0')}:00`, axis: String(h), value: Math.round(v * 10) / 10 }))} format={(v) => tx(`${num(v, 1)} طلب`, `${num(v, 1)} orders`)} height={180} />
        </Card>
      </div>

      <Card className="mt-5" title={tx('أعلى ١٠ منتجات', 'Top 10 products')} body="p-0 sm:p-0">
        <Table
          className="mt-3"
          head={
            <>
              <th className={th}>#</th>
              <th className={th}>{tx('المنتج', 'Product')}</th>
              <th className={th}>{tx('القسم', 'Aisle')}</th>
              <th className={th}>{tx('الوحدات', 'Units')}</th>
              <th className={cn(th, 'text-end')}>{tx('المبيعات', 'Sales')}</th>
            </>
          }
        >
          {top.map(([pid, x], i) => {
            const p = store.productById(pid);
            if (!p) return null;
            return (
              <tr key={pid}>
                <td className={cn(td, 'num text-subtle')}>{i + 1}</td>
                <td className={td}>
                  <span className="flex items-center gap-3">
                    <span className="tile h-9 w-9 shrink-0 rounded-lg"><Img src={p.img} alt="" /></span>
                    <b className="font-semibold">{nm(p.name)}</b>
                  </span>
                </td>
                <td className={cn(td, 'text-muted')}>{nm(store.categories.find((c) => c.id === p.cat)?.name ?? { ar: '', en: '' })}</td>
                <td className={cn(td, 'num')}>{num(x.units)}</td>
                <td className={cn(td, 'num text-end font-semibold')}>{money(x.revenue)}</td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </Guard>
  );
}
