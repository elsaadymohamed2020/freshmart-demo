'use client';

import { useState } from 'react';
import { Eye, Lock, Minus, Pencil, UserPlus, UserRoundCheck } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import { MODULES, type Access, type Module, type Staff } from '@/store/types';
import { Badge, Modal, Segmented, Switch } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { Field, Guard, Initial, PageHead, Table, td, th, useAgo, useCan } from './ui';
import { cn, uid } from '@/lib/utils';

const NEXT: Record<Access, Access> = { none: 'view', view: 'edit', edit: 'none' };

export function useModuleText() {
  const { tx } = useLang();
  return (m: Module) =>
    ({
      overview: tx('نظرة عامة', 'Overview'),
      orders: tx('الطلبات', 'Orders'),
      products: tx('المنتجات', 'Products'),
      inventory: tx('المخزون', 'Inventory'),
      customers: tx('العملاء', 'Customers'),
      promotions: tx('العروض', 'Promotions'),
      delivery: tx('التوصيل', 'Delivery'),
      suppliers: tx('الموردين', 'Suppliers'),
      reports: tx('التقارير', 'Reports'),
      staff: tx('الفريق والصلاحيات', 'Staff & roles'),
    })[m];
}

function AccessChip({ a }: { a: Access }) {
  const { tx } = useLang();
  if (a === 'edit') return <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-1 text-caption font-semibold text-ok"><Pencil size={12} /> {tx('تعديل', 'Edit')}</span>;
  if (a === 'view') return <span className="inline-flex items-center gap-1.5 rounded-full bg-info-soft px-2.5 py-1 text-caption font-semibold text-info"><Eye size={12} /> {tx('عرض', 'View')}</span>;
  return <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption text-subtle"><Minus size={12} /> {tx('مفيش', 'None')}</span>;
}

function AddStaff({ onClose }: { onClose: () => void }) {
  const { tx, nm } = useLang();
  const store = useStore();
  const toast = useToast();
  const [d, setD] = useState({ ar: '', en: '', phone: '', role: 'picker' });
  const valid = d.ar.trim() && d.en.trim() && /^01\d{9}$/.test(d.phone);
  return (
    <Modal
      open
      onClose={onClose}
      width={500}
      title={tx('موظف جديد', 'New team member')}
      footer={
        <button
          type="button"
          disabled={!valid}
          onClick={() => {
            const s: Staff = { id: uid('st'), name: { ar: d.ar.trim(), en: d.en.trim() }, role: d.role, phone: d.phone, active: true, lastSeen: Date.now(), courier: d.role === 'courier' ? { vehicle: { ar: 'موتوسيكل', en: 'Motorbike' }, plate: '—' } : undefined };
            store.upsertStaff(s);
            toast(tx('اتضاف للفريق', 'Added to the team'), { sub: d.ar });
            onClose();
          }}
          className="btn-brand h-11 w-full text-small"
        >
          {tx('ضيف', 'Add')}
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tx('الاسم بالعربي', 'Name (Arabic)')}><input dir="rtl" value={d.ar} onChange={(e) => setD({ ...d, ar: e.target.value })} className="field" data-autofocus /></Field>
        <Field label={tx('الاسم بالإنجليزي', 'Name (English)')}><input dir="ltr" value={d.en} onChange={(e) => setD({ ...d, en: e.target.value })} className="field text-start" /></Field>
        <Field label={tx('الموبايل', 'Mobile')}><input dir="ltr" inputMode="tel" value={d.phone} onChange={(e) => setD({ ...d, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })} className="field num text-start" placeholder="01xxxxxxxxx" /></Field>
        <Field label={tx('الدور', 'Role')}>
          <select value={d.role} onChange={(e) => setD({ ...d, role: e.target.value })} className="field">
            {store.s.roles.filter((r) => r.id !== 'owner').map((r) => <option key={r.id} value={r.id}>{nm(r.name)}</option>)}
          </select>
        </Field>
      </div>
    </Modal>
  );
}

export default function StaffView() {
  const { tx, nm } = useLang();
  const store = useStore();
  const toast = useToast();
  const ago = useAgo();
  const modText = useModuleText();
  const { edit } = useCan('staff');
  const [tab, setTab] = useState<'team' | 'roles'>('team');
  const [adding, setAdding] = useState(false);
  const roles = store.s.roles ?? [];

  return (
    <Guard m="staff">
      <PageHead
        title={tx('الفريق والصلاحيات', 'Staff & roles')}
        sub={tx('كل موظف بيشوف ويعدّل اللي دوره يسمح بيه بس.', 'Everyone sees and changes only what their role allows.')}
        actions={
          <>
            <Segmented id="staff" size="sm" value={tab} onChange={setTab} options={[{ value: 'team', label: tx('الفريق', 'Team') }, { value: 'roles', label: tx('الأدوار والصلاحيات', 'Roles & permissions') }]} />
            {edit && tab === 'team' && <button type="button" onClick={() => setAdding(true)} className="btn-brand h-10 px-4 text-small"><UserPlus size={15} /> {tx('موظف', 'Member')}</button>}
          </>
        }
      />

      {tab === 'team' ? (
        <div className="rounded-2xl border border-line bg-surface">
          <Table
            head={
              <>
                <th className={th}>{tx('الاسم', 'Name')}</th>
                <th className={th}>{tx('الدور', 'Role')}</th>
                <th className={th}>{tx('آخر ظهور', 'Last seen')}</th>
                <th className={th}>{tx('شغّال', 'Active')}</th>
                <th className={cn(th, 'text-end')}>{tx('جرّب', 'Preview')}</th>
              </>
            }
          >
            {(store.s.staff ?? []).map((x) => {
              const r = roles.find((y) => y.id === x.role);
              const me = x.id === store.s.actingAs;
              return (
                <tr key={x.id} className={cn(!x.active && 'opacity-55')}>
                  <td className={td}>
                    <span className="flex items-center gap-3">
                      <Initial name={nm(x.name)} />
                      <span>
                        <b className="block font-semibold">{nm(x.name)} {me && <Badge tone="ink" className="ms-1">{tx('إنت', 'You')}</Badge>}</b>
                        <bdi className="ltr num text-caption text-subtle">{x.phone}</bdi>
                      </span>
                    </span>
                  </td>
                  <td className={td}>
                    {x.role === 'owner' || !edit ? (
                      <span className="flex items-center gap-1.5 text-muted">{x.role === 'owner' && <Lock size={12} />}{r ? nm(r.name) : ''}</span>
                    ) : (
                      <select
                        value={x.role}
                        onChange={(e) => {
                          store.upsertStaff({ ...x, role: e.target.value });
                          toast(tx('الدور اتغيّر', 'Role changed'), { sub: nm(x.name) });
                        }}
                        className="field h-9 w-44 text-small"
                      >
                        {roles.filter((y) => y.id !== 'owner').map((y) => <option key={y.id} value={y.id}>{nm(y.name)}</option>)}
                      </select>
                    )}
                  </td>
                  <td className={cn(td, 'text-muted')}>{ago(x.lastSeen, store.now)}</td>
                  <td className={td}><Switch on={x.active} disabled={!edit || x.role === 'owner'} label={tx('شغّال', 'Active')} onChange={(v) => store.upsertStaff({ ...x, active: v })} /></td>
                  <td className={cn(td, 'text-end')}>
                    {x.role !== 'courier' && x.active && !me && (
                      <button
                        type="button"
                        onClick={() => {
                          store.setActingAs(x.id);
                          toast(tx(`داخل دلوقتي باسم ${nm(x.name)}`, `Now acting as ${nm(x.name)}`), { sub: r ? nm(r.name) : '' });
                        }}
                        className="btn-line h-8 px-3 text-caption"
                      >
                        <UserRoundCheck size={13} /> {tx('ادخل باسمه', 'Act as')}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface">
          <div className="slim-scroll overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse">
              <thead className="border-b border-line bg-canvas/60">
                <tr>
                  <th className={cn(th, 'w-44')}>{tx('الصفحة', 'Page')}</th>
                  {roles.map((r) => (
                    <th key={r.id} className={cn(th, 'text-center')}>
                      <span className="flex items-center justify-center gap-1.5 text-small text-ink">{r.locked && <Lock size={12} className="text-subtle" />}{nm(r.name)}</span>
                      <span className="block font-normal text-micro text-subtle">{nm(r.desc)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {MODULES.map((m) => (
                  <tr key={m}>
                    <td className={cn(td, 'font-medium')}>{modText(m)}</td>
                    {roles.map((r) => {
                      const a = r.perms[m];
                      const locked = r.locked || !edit;
                      return (
                        <td key={r.id} className={cn(td, 'text-center')}>
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              const next = NEXT[a];
                              store.updateRole(r.id, { perms: { ...r.perms, [m]: next } });
                            }}
                            className={cn('rounded-full transition-transform', !locked && 'hover:scale-105')}
                            title={locked ? '' : tx('دوس عشان تغيّر', 'Click to change')}
                          >
                            <AccessChip a={a} />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3.5 text-caption text-subtle">
            {tx('دوس على أي خانة عشان تقلب بين: لأ ← عرض ← تعديل. المالك ثابت. جرّب "ادخل باسمه" من تاب الفريق عشان تشوف النتيجة.', 'Click a cell to cycle None → View → Edit. Owner is fixed. Use “Act as” on the Team tab to see the result.')}
          </p>
        </div>
      )}

      {adding && <AddStaff onClose={() => setAdding(false)} />}
    </Guard>
  );
}
