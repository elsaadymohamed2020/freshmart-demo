'use client';

import { useState } from 'react';
import { ClipboardList, PackageCheck, Phone, Plus, Send, Star, Trash2, X } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { PurchaseOrder } from '@/store/types';
import { Badge, Drawer, Img, Iso, Modal, Segmented } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Guard, Initial, PageHead, PO_TONE, Table, td, th, useCan, usePoText } from './ui';
import { suggestQty } from './InventoryView';
import { DAY, cn } from '@/lib/utils';

const poTotal = (po: PurchaseOrder) => po.lines.reduce((a, l) => a + l.qty * l.cost, 0);

function NewPO({ onClose, supplierId }: { onClose: () => void; supplierId?: string }) {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const toast = useToast();
  const [sup, setSup] = useState(supplierId ?? store.s.suppliers[0]?.id);
  const products = store.s.products.filter((p) => p.supplier === sup);
  const [lines, setLines] = useState<{ pid: string; vid: string; qty: number; cost: number }[]>(() =>
    products.flatMap((p) => p.variants.filter((v) => v.stock <= v.min).map((v) => ({ pid: p.id, vid: v.id, qty: suggestQty(v), cost: v.cost }))),
  );
  const [add, setAdd] = useState('');
  const s = store.supplierById(sup);
  const options = products.flatMap((p) => p.variants.map((v) => ({ key: `${p.id}|${v.id}`, p, v })));
  return (
    <Modal
      open
      onClose={onClose}
      width={640}
      title={tx('طلب شراء جديد', 'New purchase order')}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-small text-muted">{tx('الإجمالي', 'Total')} <b className="num text-body text-ink">{money(lines.reduce((a, l) => a + l.qty * l.cost, 0))}</b></span>
          <button
            type="button"
            disabled={!lines.length}
            onClick={() => {
              const id = store.createPO({ supplier: sup, lines, status: 'draft', expectedAt: Date.now() + (s?.leadDays ?? 1) * DAY });
              toast(tx(`طلب الشراء ${id} اتعمل`, `Purchase order ${id} created`), { sub: s ? nm(s.name) : '' });
              onClose();
            }}
            className="btn-brand h-11 px-6 text-small"
          >
            {tx('احفظ كمسودة', 'Save as draft')}
          </button>
        </div>
      }
    >
      <Field label={tx('المورد', 'Supplier')}>
        <select
          value={sup}
          onChange={(e) => {
            setSup(e.target.value);
            const ps = store.s.products.filter((p) => p.supplier === e.target.value);
            setLines(ps.flatMap((p) => p.variants.filter((v) => v.stock <= v.min).map((v) => ({ pid: p.id, vid: v.id, qty: suggestQty(v), cost: v.cost }))));
          }}
          className="field"
        >
          {store.s.suppliers.map((x) => <option key={x.id} value={x.id}>{nm(x.name)}</option>)}
        </select>
      </Field>
      <p className="mt-2 text-caption text-subtle">{tx('ضفنا لك أوتوماتيك الأصناف اللي قرّبت تخلص بكمية تكفي ٣ أضعاف الحد الأدنى.', 'Low items were added automatically, topped up to three times their minimum.')}</p>
      <ul className="mt-4 space-y-2">
        {lines.map((l, i) => {
          const p = store.productById(l.pid);
          const v = p?.variants.find((x) => x.id === l.vid);
          return (
            <li key={`${l.pid}|${l.vid}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-2.5">
              <span className="tile h-10 w-10 shrink-0 rounded-lg">{p && <Img src={p.img} alt="" />}</span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-small font-medium text-ink">{p ? nm(p.name) : ''}</b>
                <span className="text-caption text-subtle">{v ? nm(v.label) : ''} · {tx('رصيد', 'stock')} <bdi className="num">{v?.stock}</bdi></span>
              </span>
              <input type="number" min={1} value={l.qty} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, +e.target.value) } : x)))} className="field num h-9 w-20 px-2 text-small" aria-label={tx('الكمية', 'Quantity')} />
              <span className="num hidden w-20 text-end text-small text-muted sm:block">{money(l.qty * l.cost)}</span>
              <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:bg-raised hover:text-alert" aria-label={tx('شيل', 'Remove')}>
                <X size={15} />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex gap-2">
        <select value={add} onChange={(e) => setAdd(e.target.value)} className="field h-10 flex-1 text-small">
          <option value="">{tx('ضيف صنف…', 'Add an item…')}</option>
          {options.filter((o) => !lines.some((l) => `${l.pid}|${l.vid}` === o.key)).map((o) => (
            <option key={o.key} value={o.key}>{nm(o.p.name)} · {nm(o.v.label)}</option>
          ))}
        </select>
        <button
          type="button"
          disabled={!add}
          onClick={() => {
            const o = options.find((x) => x.key === add);
            if (o) setLines([...lines, { pid: o.p.id, vid: o.v.id, qty: suggestQty(o.v), cost: o.v.cost }]);
            setAdd('');
          }}
          className="btn-line h-10 px-4 text-small"
        >
          <Plus size={14} /> {tx('ضيف', 'Add')}
        </button>
      </div>
    </Modal>
  );
}

function PODetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { tx, nm, money, dayLabel } = useLang();
  const store = useStore();
  const toast = useToast();
  const poText = usePoText();
  const { edit } = useCan('suppliers');
  const po = store.s.pos?.find((x) => x.id === id);
  const sup = po ? store.supplierById(po.supplier) : undefined;
  const steps = ['draft', 'sent', 'received'] as const;
  return (
    <Drawer
      open={!!po}
      onClose={onClose}
      width={520}
      title={po && <span className="flex items-center gap-2.5"><Iso>{po.id}</Iso> <Badge tone={PO_TONE[po.status]} dot>{poText(po.status)}</Badge></span>}
      footer={
        po && edit && (po.status === 'draft' || po.status === 'sent') && (
          <div className="flex gap-2">
            {po.status === 'draft' ? (
              <button type="button" onClick={() => { store.setPOStatus(po.id, 'sent'); toast(tx('اتبعت للمورد', 'Sent to supplier'), { sub: sup ? nm(sup.name) : '' }); }} className="btn-brand h-11 flex-1 text-small">
                <Send size={15} /> {tx('ابعت للمورد', 'Send to supplier')}
              </button>
            ) : (
              <button type="button" onClick={() => { store.setPOStatus(po.id, 'received'); toast(tx('البضاعة اتستلمت والمخزون زاد', 'Received — stock increased'), { sub: `${po.lines.reduce((a, l) => a + l.qty, 0)} ${tx('وحدة', 'units')}` }); }} className="btn-brand h-11 flex-1 text-small">
                <PackageCheck size={16} /> {tx('استلمت البضاعة', 'Mark received')}
              </button>
            )}
            <button type="button" onClick={() => { store.setPOStatus(po.id, 'cancelled'); toast(tx('طلب الشراء اتلغى', 'Purchase order cancelled')); }} className="btn-line h-11 px-4 text-small text-alert">
              <Trash2 size={14} /> {tx('إلغاء', 'Cancel')}
            </button>
          </div>
        )
      }
    >
      {po && (
        <div className="space-y-5 p-5">
          {po.status !== 'cancelled' && (
            <div className="grid grid-cols-3 gap-2">
              {steps.map((s, i) => {
                const done = steps.indexOf(po.status as (typeof steps)[number]) >= i;
                return (
                  <div key={s} className="text-center">
                    <div className={cn('h-1.5 rounded-full', done ? 'bg-brand' : 'bg-line')} />
                    <span className={cn('mt-1.5 block text-caption font-medium', done ? 'text-ink' : 'text-subtle')}>{poText(s)}</span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="rounded-2xl border border-line bg-surface p-4 text-small">
            <b className="block text-body font-semibold text-ink">{sup ? nm(sup.name) : ''}</b>
            <span className="text-muted">{sup ? nm(sup.contact) : ''} · <bdi className="ltr num">{sup?.phone}</bdi></span>
            <p className="mt-2 text-caption text-subtle">
              {tx('اتعمل', 'Created')} {dayLabel(po.createdAt)} · {po.status === 'received' && po.receivedAt ? `${tx('اتستلم', 'received')} ${dayLabel(po.receivedAt)}` : `${tx('متوقع', 'expected')} ${dayLabel(po.expectedAt)}`} · {sup ? nm(sup.terms) : ''}
            </p>
          </div>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {po.lines.map((l) => {
              const p = store.productById(l.pid);
              const v = p?.variants.find((x) => x.id === l.vid);
              return (
                <li key={`${l.pid}|${l.vid}`} className="flex items-center gap-3 px-4 py-3">
                  <span className="tile h-10 w-10 shrink-0 rounded-lg">{p && <Img src={p.img} alt="" />}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-small font-medium text-ink">{p ? nm(p.name) : l.pid}</b>
                    <span className="text-caption text-subtle">{v ? nm(v.label) : ''} · <bdi className="num">{money(l.cost)}</bdi> {tx('للوحدة', 'each')}</span>
                  </span>
                  <span className="num text-small text-muted">×{l.qty}</span>
                  <b className="num w-24 text-end text-small">{money(l.qty * l.cost)}</b>
                </li>
              );
            })}
          </ul>
          <p className="flex justify-between px-1 text-body"><span className="font-semibold">{tx('الإجمالي', 'Total')}</span><b className="num">{money(poTotal(po))}</b></p>
        </div>
      )}
    </Drawer>
  );
}

export default function SuppliersView() {
  const { tx, nm, money, dayLabel } = useLang();
  const store = useStore();
  const poText = usePoText();
  const { edit } = useCan('suppliers');
  const [tab, setTab] = useState<'pos' | 'suppliers'>('pos');
  const [newFor, setNewFor] = useState<string | null | undefined>(undefined);
  const [open, setOpen] = useState<string | null>(null);
  const pos = [...(store.s.pos ?? [])].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <Guard m="suppliers">
      <PageHead
        title={tx('الموردين وطلبات الشراء', 'Suppliers & purchasing')}
        sub={tx('لما طلب الشراء يتستلم، المخزون بيزيد أوتوماتيك.', 'Receiving a purchase order tops up stock automatically.')}
        actions={
          <>
            <Segmented id="sup" size="sm" value={tab} onChange={setTab} options={[{ value: 'pos', label: tx('طلبات الشراء', 'Purchase orders') }, { value: 'suppliers', label: tx('الموردين', 'Suppliers') }]} />
            {edit && <button type="button" onClick={() => setNewFor(null)} className="btn-brand h-10 px-4 text-small"><ClipboardList size={15} /> {tx('طلب شراء', 'Purchase order')}</button>}
          </>
        }
      />

      {tab === 'pos' ? (
        <div className="rounded-2xl border border-line bg-surface">
          <Table
            head={
              <>
                <th className={th}>{tx('الطلب', 'PO')}</th>
                <th className={th}>{tx('المورد', 'Supplier')}</th>
                <th className={th}>{tx('الأصناف', 'Lines')}</th>
                <th className={th}>{tx('الميعاد', 'Date')}</th>
                <th className={th}>{tx('الحالة', 'Status')}</th>
                <th className={cn(th, 'text-end')}>{tx('القيمة', 'Value')}</th>
              </>
            }
          >
            {pos.map((po) => {
              const sup = store.supplierById(po.supplier);
              return (
                <tr key={po.id} onClick={() => setOpen(po.id)} className={cn('cursor-pointer hover:bg-canvas', po.status === 'cancelled' && 'opacity-50')}>
                  <td className={cn(td, 'font-semibold')}><Iso>{po.id}</Iso></td>
                  <td className={td}>{sup ? nm(sup.name) : ''}</td>
                  <td className={cn(td, 'text-muted')}>
                    <span className="flex -space-x-2 rtl:space-x-reverse">
                      {po.lines.slice(0, 4).map((l) => {
                        const p = store.productById(l.pid);
                        return <span key={`${l.pid}${l.vid}`} className="tile h-8 w-8 rounded-full ring-2 ring-surface">{p && <Img src={p.img} alt="" />}</span>;
                      })}
                    </span>
                  </td>
                  <td className={cn(td, 'text-muted')}>{po.status === 'received' && po.receivedAt ? dayLabel(po.receivedAt) : dayLabel(po.expectedAt)}</td>
                  <td className={td}><Badge tone={PO_TONE[po.status]} dot>{poText(po.status)}</Badge></td>
                  <td className={cn(td, 'num text-end font-semibold')}>{money(poTotal(po))}</td>
                </tr>
              );
            })}
          </Table>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {store.s.suppliers.map((x) => {
            const open = pos.filter((po) => po.supplier === x.id && (po.status === 'draft' || po.status === 'sent')).length;
            const items = store.s.products.filter((p) => p.supplier === x.id);
            const low = items.flatMap((p) => p.variants).filter((v) => v.stock <= v.min).length;
            return (
              <Card key={x.id}>
                <div className="flex items-start gap-3">
                  <Initial name={nm(x.name)} className="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <b className="block font-display text-body text-ink">{nm(x.name)}</b>
                    <span className="text-caption text-subtle">{nm(x.contact)}</span>
                  </div>
                  <span className="flex items-center gap-1 text-caption font-semibold text-ink"><Star size={13} className="fill-ink" /> <bdi className="num">{x.rating}</bdi></span>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-raised py-2"><dd className="num font-semibold text-ink">{items.length}</dd><dt className="text-micro text-subtle">{tx('منتج', 'products')}</dt></div>
                  <div className="rounded-xl bg-raised py-2"><dd className="num font-semibold text-ink">{x.leadDays || tx('نفس اليوم', 'same day')}</dd><dt className="text-micro text-subtle">{tx('أيام توريد', 'lead days')}</dt></div>
                  <div className="rounded-xl bg-raised py-2"><dd className={cn('num font-semibold', low ? 'text-alert' : 'text-ink')}>{low}</dd><dt className="text-micro text-subtle">{tx('قليل', 'low')}</dt></div>
                </dl>
                <p className="mt-3 text-caption text-muted">{nm(x.terms)} · {open ? tx(`${open} طلب مفتوح`, `${open} open POs`) : tx('مفيش طلبات مفتوحة', 'no open POs')}</p>
                <div className="mt-4 flex gap-2">
                  <a href={`tel:${x.phone}`} className="btn-line h-9 flex-1 text-caption"><Phone size={13} /> {tx('اتصل', 'Call')}</a>
                  {edit && <button type="button" onClick={() => setNewFor(x.id)} className="btn-soft h-9 flex-1 text-caption"><Plus size={13} /> {tx('طلب شراء', 'New PO')}</button>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {newFor !== undefined && <NewPO supplierId={newFor ?? undefined} onClose={() => setNewFor(undefined)} />}
      <PODetail id={open} onClose={() => setOpen(null)} />
    </Guard>
  );
}
