'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowDownToLine, ArrowUpFromLine, ClipboardPlus, PackageCheck, PackageX, Search, SlidersHorizontal } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Product, StockMove, Variant } from '@/store/types';
import { Badge, Img, Iso, Modal, Segmented } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Guard, Kpi, PageHead, Table, td, th, useAgo, useCan } from './ui';
import { DAY, cn } from '@/lib/utils';

type Row = { p: Product; v: Variant };

export function useMoveText() {
  const { tx } = useLang();
  return (r: StockMove['reason']) => ({ order: tx('طلب', 'Order'), cancel: tx('إلغاء طلب', 'Cancelled order'), po: tx('استلام من مورد', 'Supplier delivery'), adjust: tx('جرد', 'Count'), waste: tx('هالك', 'Waste') })[r];
}

/** Suggested reorder quantity: back up to three times the minimum. */
export const suggestQty = (v: Variant) => Math.max(v.min * 3 - v.stock, v.min);

function AdjustModal({ row, onClose }: { row: Row; onClose: () => void }) {
  const { tx, nm } = useLang();
  const store = useStore();
  const toast = useToast();
  const [mode, setMode] = useState<'adjust' | 'waste' | 'po'>('adjust');
  const [qty, setQty] = useState(mode === 'adjust' ? row.v.stock : 1);
  const delta = mode === 'adjust' ? qty - row.v.stock : mode === 'waste' ? -Math.abs(qty) : Math.abs(qty);
  const after = Math.max(0, row.v.stock + delta);
  return (
    <Modal
      open
      onClose={onClose}
      width={480}
      title={`${nm(row.p.name)} · ${nm(row.v.label)}`}
      footer={
        <button
          type="button"
          disabled={delta === 0}
          onClick={() => {
            store.adjustStock(row.p.id, row.v.id, delta, mode);
            toast(tx('المخزون اتحدّث', 'Stock updated'), { sub: `${nm(row.p.name)}: ${row.v.stock} → ${after}` });
            onClose();
          }}
          className="btn-brand h-11 w-full text-small"
        >
          {tx('احفظ الحركة', 'Save movement')}
        </button>
      }
    >
      <Segmented
        id="adj"
        value={mode}
        onChange={(m) => {
          setMode(m);
          setQty(m === 'adjust' ? row.v.stock : 1);
        }}
        options={[
          { value: 'adjust', label: tx('جرد', 'Count') },
          { value: 'po', label: tx('استلام', 'Receive') },
          { value: 'waste', label: tx('هالك', 'Waste') },
        ]}
      />
      <Field className="mt-5" label={mode === 'adjust' ? tx('العدد الفعلي على الرف', 'Actual count on the shelf') : mode === 'po' ? tx('الكمية المستلمة', 'Quantity received') : tx('الكمية الهالكة', 'Quantity wasted')}>
        <input type="number" min={0} value={qty} onChange={(e) => setQty(Math.max(0, +e.target.value))} className="field num" data-autofocus />
      </Field>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-raised p-3 text-center text-small">
        <div><span className="block text-caption text-subtle">{tx('دلوقتي', 'Now')}</span><b className="num">{row.v.stock}</b></div>
        <div><span className="block text-caption text-subtle">{tx('الحركة', 'Change')}</span><b className={cn('num', delta < 0 ? 'text-alert' : delta > 0 ? 'text-ok' : '')}><bdi className="ltr">{delta > 0 ? '+' : ''}{delta}</bdi></b></div>
        <div><span className="block text-caption text-subtle">{tx('بعدها', 'After')}</span><b className={cn('num', after <= row.v.min ? 'text-alert' : 'text-ink')}>{after}</b></div>
      </div>
    </Modal>
  );
}

export default function InventoryView() {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const toast = useToast();
  const params = useSearchParams();
  const ago = useAgo();
  const moveText = useMoveText();
  const { edit } = useCan('inventory');
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>(params.get('low') === '1' ? 'low' : 'all');
  const [q, setQ] = useState('');
  const [adj, setAdj] = useState<Row | null>(null);

  const rows: Row[] = useMemo(() => (store.s.products ?? []).flatMap((p) => p.variants.map((v) => ({ p, v }))), [store.s.products]);
  const low = rows.filter((r) => r.v.stock > 0 && r.v.stock <= r.v.min);
  const out = rows.filter((r) => r.v.stock <= 0);
  const value = rows.reduce((a, r) => a + r.v.stock * r.v.cost, 0);
  const n = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => (filter === 'all' ? true : filter === 'low' ? r.v.stock <= r.v.min : r.v.stock <= 0))
    .filter((r) => !n || `${r.p.name.ar} ${r.p.name.en} ${r.v.sku}`.toLowerCase().includes(n))
    .sort((a, b) => a.v.stock / Math.max(a.v.min, 1) - b.v.stock / Math.max(b.v.min, 1));

  const openPos = (store.s.pos ?? []).filter((po) => po.status === 'draft' || po.status === 'sent');
  const incoming = (r: Row) => openPos.reduce((a, po) => a + po.lines.filter((l) => l.pid === r.p.id && l.vid === r.v.id).reduce((b, l) => b + l.qty, 0), 0);

  const reorder = (r: Row) => {
    const sup = store.supplierById(r.p.supplier);
    const draft = (store.s.pos ?? []).find((po) => po.status === 'draft' && po.supplier === r.p.supplier);
    const qty = suggestQty(r.v);
    if (draft) {
      // add to the supplier's open draft
      store.updatePO(draft.id, { lines: [...draft.lines.filter((l) => !(l.pid === r.p.id && l.vid === r.v.id)), { pid: r.p.id, vid: r.v.id, qty, cost: r.v.cost }] });
    } else {
      store.createPO({ supplier: r.p.supplier, lines: [{ pid: r.p.id, vid: r.v.id, qty, cost: r.v.cost }], status: 'draft', expectedAt: Date.now() + (sup?.leadDays ?? 1) * DAY });
    }
    toast(tx('اتعمل طلب شراء مسودة', 'Draft purchase order created'), { sub: `${sup ? nm(sup.name) : ''} · ${nm(r.p.name)} × ${qty}` });
  };

  return (
    <Guard m="inventory">
      <PageHead title={tx('المخزون', 'Inventory')} sub={tx('كل حجم ليه رصيد وحد أدنى. أي صنف يوصل للحد بيطلع تنبيه.', 'Every size has its own stock and minimum. Anything that hits its minimum raises an alert.')} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={tx('أصناف (SKU)', 'SKUs')} value={rows.length} />
        <Kpi label={tx('قرّب يخلص', 'Running low')} value={<span className="text-alert">{low.length}</span>} foot={tx('عند الحد الأدنى أو أقل', 'at or below minimum')} />
        <Kpi label={tx('خلص', 'Out of stock')} value={<span className={out.length ? 'text-alert' : ''}>{out.length}</span>} foot={tx('مش ظاهر للبيع', 'not sellable')} />
        <Kpi label={tx('قيمة المخزون', 'Stock value')} value={money(value)} foot={tx('بسعر التكلفة', 'at cost')} />
      </div>

      <div className="mt-6 grid gap-5 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Segmented
              id="inv"
              size="sm"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: <>{tx('الكل', 'All')} <bdi className="num opacity-60">{rows.length}</bdi></> },
                { value: 'low', label: <>{tx('قليل', 'Low')} <bdi className="num opacity-60">{low.length + out.length}</bdi></> },
                { value: 'out', label: <>{tx('خلص', 'Out')} <bdi className="num opacity-60">{out.length}</bdi></> },
              ]}
            />
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('اسم أو SKU…', 'Name or SKU…')} className="field h-10 ps-10 text-small" />
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface">
            <Table
              head={
                <>
                  <th className={th}>{tx('الصنف', 'Item')}</th>
                  <th className={th}>SKU</th>
                  <th className={th}>{tx('الرصيد', 'On hand')}</th>
                  <th className={th}>{tx('الحالة', 'Status')}</th>
                  <th className={th}>{tx('جاي في الطريق', 'Incoming')}</th>
                  <th className={cn(th, 'text-end')}>{tx('إجراء', 'Action')}</th>
                </>
              }
            >
              {shown.map((r) => {
                const isOut = r.v.stock <= 0;
                const isLow = !isOut && r.v.stock <= r.v.min;
                const inc = incoming(r);
                return (
                  <tr key={r.v.sku} className={cn(isLow || isOut ? 'bg-alert-soft/30' : '')}>
                    <td className={td}>
                      <span className="flex items-center gap-3">
                        <span className="tile h-10 w-10 shrink-0 rounded-lg"><Img src={r.p.img} alt="" /></span>
                        <span className="min-w-0">
                          <b className="block truncate font-semibold">{nm(r.p.name)}</b>
                          <span className="text-caption text-subtle">{nm(r.v.label)}</span>
                        </span>
                      </span>
                    </td>
                    <td className={cn(td, 'text-caption text-muted')}><Iso>{r.v.sku}</Iso></td>
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <b className={cn('num w-8 font-semibold', isLow || isOut ? 'text-alert' : 'text-ink')}>{r.v.stock}</b>
                        <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-raised sm:block">
                          <div className={cn('h-full rounded-full', isLow || isOut ? 'bg-alert' : 'bg-brand/70')} style={{ width: `${Math.min(100, (r.v.stock / (r.v.min * 4)) * 100)}%` }} />
                        </div>
                      </div>
                      <span className="text-caption text-subtle">{tx('الحد', 'min')} <bdi className="num">{r.v.min}</bdi></span>
                    </td>
                    <td className={td}>
                      {isOut ? <Badge tone="alert" dot>{tx('خلص', 'Out')}</Badge> : isLow ? <Badge tone="alert" dot>{tx('قليل', 'Low')}</Badge> : <Badge tone="ok" dot>{tx('كويس', 'OK')}</Badge>}
                    </td>
                    <td className={cn(td, 'num text-muted')}>{inc ? <span className="text-info">+{inc}</span> : '—'}</td>
                    <td className={cn(td, 'text-end')}>
                      <div className="flex justify-end gap-1.5">
                        {edit && (isLow || isOut) && !inc && (
                          <button type="button" onClick={() => reorder(r)} className="btn-soft h-8 px-3 text-caption">
                            <ClipboardPlus size={13} /> {tx('اطلب', 'Reorder')}
                          </button>
                        )}
                        {edit && (
                          <button type="button" onClick={() => setAdj(r)} className="btn-line h-8 px-3 text-caption" aria-label={tx('حركة مخزون', 'Stock movement')}>
                            <SlidersHorizontal size={13} /> {tx('تعديل', 'Adjust')}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </Table>
            {!shown.length && <p className="py-12 text-center text-small text-muted">{tx('كل حاجة فوق الحد الأدنى 👌', 'Everything is above its minimum 👌')}</p>}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-1 2xl:content-start">
          <Card title={tx('طلبات شراء مفتوحة', 'Open purchase orders')} action={<Link href="/admin/suppliers" className="text-small font-semibold text-brand hover:underline">{tx('الموردين', 'Suppliers')}</Link>}>
            {openPos.length ? (
              <ul className="space-y-3">
                {openPos.map((po) => {
                  const sup = store.supplierById(po.supplier);
                  return (
                    <li key={po.id} className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <b className="block text-small font-semibold text-ink"><Iso>{po.id}</Iso></b>
                        <span className="block truncate text-caption text-subtle">{sup ? nm(sup.name) : ''} · {po.lines.length} {tx('صنف', 'lines')}</span>
                      </span>
                      <Badge tone={po.status === 'sent' ? 'info' : 'neutral'}>{po.status === 'sent' ? tx('اتبعت', 'Sent') : tx('مسودة', 'Draft')}</Badge>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-4 text-center text-small text-muted">{tx('مفيش طلبات مفتوحة', 'None open')}</p>
            )}
          </Card>
          <Card title={tx('آخر حركات المخزون', 'Latest stock movements')}>
            {store.s.moves?.length ? (
              <ul className="space-y-3">
                {store.s.moves.slice(0, 8).map((m) => {
                  const p = store.productById(m.pid);
                  const v = p?.variants.find((x) => x.id === m.vid);
                  return (
                    <li key={m.id} className="flex items-center gap-3">
                      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', m.delta < 0 ? 'bg-raised text-muted' : 'bg-ok-soft text-ok')}>
                        {m.delta < 0 ? <ArrowUpFromLine size={14} /> : m.reason === 'po' ? <PackageCheck size={14} /> : <ArrowDownToLine size={14} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block truncate text-small font-medium text-ink">{p ? nm(p.name) : m.pid} <span className="font-normal text-subtle">{v ? nm(v.label) : ''}</span></b>
                        <span className="text-caption text-subtle">{moveText(m.reason)}{m.ref ? <> · <Iso>{m.ref}</Iso></> : null} · {ago(m.at, store.now)}</span>
                      </span>
                      <b className={cn('num text-small', m.delta < 0 ? 'text-ink' : 'text-ok')}><bdi className="ltr">{m.delta > 0 ? '+' : ''}{m.delta}</bdi></b>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="flex flex-col items-center gap-2 py-6 text-center text-small text-muted">
                <PackageX size={20} className="text-subtle" />
                {tx('الحركات هتظهر هنا مع أول طلب أو جرد.', 'Movements appear here with the first order or count.')}
              </p>
            )}
          </Card>
        </div>
      </div>

      {adj && <AdjustModal row={adj} onClose={() => setAdj(null)} />}
    </Guard>
  );
}
