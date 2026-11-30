'use client';

import { useMemo, useState } from 'react';
import { Check, Pause, Play, Plus, Search, Square, Ticket, Trash2, Zap } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Coupon, CouponType, FlashSale } from '@/store/types';
import { flashState } from '@/lib/pricing';
import { Badge, Countdown, Img, Iso, Modal, Segmented, Switch } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { Field, Guard, PageHead, Table, td, th, useCan } from './ui';
import { DAY, cn, startOfDay, uid } from '@/lib/utils';

function FlashModal({ onClose }: { onClose: () => void }) {
  const { tx, nm, money, lang } = useLang();
  const store = useStore();
  const toast = useToast();
  const [title, setTitle] = useState({ ar: 'عرض الساعة', en: 'Happy hour' });
  const [percent, setPercent] = useState(20);
  const [pids, setPids] = useState<string[]>([]);
  const [start, setStart] = useState<'now' | 'evening' | 'tomorrow'>('now');
  const [hours, setHours] = useState(4);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return store.products.filter((p) => !n || `${p.name.ar} ${p.name.en}`.toLowerCase().includes(n));
  }, [q, store.products]);
  const toggle = (id: string) => setPids((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const startsAt = start === 'now' ? Date.now() : start === 'evening' ? startOfDay() + 18 * 3600000 : startOfDay() + DAY + 9 * 3600000;
  const valid = pids.length > 0 && title.ar.trim() && title.en.trim() && percent > 0 && percent <= 70;

  const create = () => {
    const f: FlashSale = { id: uid('fs'), title, pids, percent, startsAt, endsAt: startsAt + hours * 3600000, active: true, createdAt: Date.now() };
    store.upsertFlash(f);
    toast(start === 'now' ? tx('العرض شغّال في المتجر دلوقتي', 'The sale is live in the store now') : tx('العرض اتجدول', 'Sale scheduled'), { tone: 'promo', sub: `${lang === 'ar' ? title.ar : title.en} · -${percent}% · ${pids.length} ${tx('منتج', 'products')}` });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      width={720}
      title={tx('عرض سريع جديد', 'New flash sale')}
      footer={
        <button type="button" onClick={create} disabled={!valid} className="btn-promo h-12 w-full text-body">
          <Zap size={17} className="fill-current" /> {start === 'now' ? tx('شغّل العرض دلوقتي', 'Launch now') : tx('جدول العرض', 'Schedule sale')} · <bdi className="num">{pids.length}</bdi> {tx('منتج', 'products')}
        </button>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={tx('اسم العرض (عربي)', 'Title (Arabic)')}><input dir="rtl" value={title.ar} onChange={(e) => setTitle({ ...title, ar: e.target.value })} className="field" /></Field>
          <Field label={tx('اسم العرض (إنجليزي)', 'Title (English)')}><input dir="ltr" value={title.en} onChange={(e) => setTitle({ ...title, en: e.target.value })} className="field text-start" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={tx('الخصم', 'Discount')}>
            <div className="flex flex-wrap gap-1.5">
              {[10, 15, 20, 25, 30].map((n) => (
                <button key={n} type="button" onClick={() => setPercent(n)} className={cn('num h-10 rounded-xl border px-3 text-small font-semibold', percent === n ? 'border-promo bg-promo text-ink' : 'border-line bg-surface text-muted hover:border-ink')}>
                  <bdi className="ltr">{n}%</bdi>
                </button>
              ))}
            </div>
          </Field>
          <Field label={tx('يبدأ', 'Starts')}>
            <select value={start} onChange={(e) => setStart(e.target.value as typeof start)} className="field">
              <option value="now">{tx('دلوقتي', 'Right now')}</option>
              <option value="evening">{tx('النهاردة ٦ م', 'Today 6 pm')}</option>
              <option value="tomorrow">{tx('بكرة ٩ ص', 'Tomorrow 9 am')}</option>
            </select>
          </Field>
          <Field label={tx('المدة', 'Duration')}>
            <select value={hours} onChange={(e) => setHours(+e.target.value)} className="field">
              {[2, 4, 8, 24].map((h) => <option key={h} value={h}>{tx(h === 24 ? 'يوم كامل' : `${h} ساعات`, h === 24 ? 'A full day' : `${h} hours`)}</option>)}
            </select>
          </Field>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="label mb-0">{tx('المنتجات', 'Products')} <bdi className="num text-subtle">({pids.length})</bdi></span>
            <div className="relative w-52">
              <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-subtle" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('دوّر…', 'Search…')} className="field h-9 ps-9 text-small" />
            </div>
          </div>
          <div className="slim-scroll grid max-h-[300px] grid-cols-3 gap-2 overflow-y-auto pe-1 sm:grid-cols-5">
            {list.map((p) => {
              const on = pids.includes(p.id);
              const v = p.variants[0];
              return (
                <button key={p.id} type="button" onClick={() => toggle(p.id)} className={cn('relative rounded-xl border p-1.5 text-start transition-colors', on ? 'border-promo bg-promo-soft' : 'border-line bg-surface hover:border-ink')}>
                  <span className="tile block aspect-square rounded-lg"><Img src={p.img} alt="" /></span>
                  <span className="mt-1 block truncate text-caption font-medium text-ink">{nm(p.name)}</span>
                  <span className="num block text-micro text-subtle">
                    {money(v.price)} → <b className="text-promo-ink">{money(Math.round(v.price * (1 - percent / 100)))}</b>
                  </span>
                  {on && <span className="absolute end-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-promo text-ink"><Check size={14} strokeWidth={3} /></span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function CouponModal({ onClose }: { onClose: () => void }) {
  const { tx, money } = useLang();
  const store = useStore();
  const toast = useToast();
  const [c, setC] = useState({ code: '', type: 'percent' as CouponType, value: 10, min: 300, limit: 200, days: 14, first: false });
  const exists = store.s.coupons.some((x) => x.code === c.code.trim());
  const valid = /^[A-Z0-9]{4,14}$/.test(c.code.trim()) && !exists && (c.type === 'delivery' || c.value > 0);
  const label = c.type === 'percent' ? { ar: `${c.value}٪ خصم على الطلب من ${c.min} ج.م`, en: `${c.value}% off orders over EGP ${c.min}` } : c.type === 'amount' ? { ar: `${c.value} ج.م خصم على الطلب من ${c.min} ج.م`, en: `EGP ${c.value} off orders over EGP ${c.min}` } : { ar: `توصيل مجاني من ${c.min} ج.م`, en: `Free delivery over EGP ${c.min}` };
  return (
    <Modal
      open
      onClose={onClose}
      width={520}
      title={tx('كوبون جديد', 'New coupon')}
      footer={
        <button
          type="button"
          disabled={!valid}
          onClick={() => {
            const cp: Coupon = { code: c.code.trim(), type: c.type, value: c.type === 'delivery' ? 0 : c.value, min: c.min, label, used: 0, limit: c.limit || undefined, active: true, expiresAt: Date.now() + c.days * DAY, firstOrderOnly: c.first, createdAt: Date.now() };
            store.upsertCoupon(cp);
            toast(tx('الكوبون شغّال', 'Coupon is live'), { tone: 'promo', sub: cp.code });
            onClose();
          }}
          className="btn-promo h-11 w-full text-small"
        >
          <Ticket size={16} /> {tx('اعمل الكوبون', 'Create coupon')}
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tx('الكود', 'Code')} hint={exists ? tx('الكود ده موجود قبل كده', 'That code already exists') : tx('حروف إنجليزي وأرقام، من ٤ لـ١٤', '4–14 letters or digits')} className="sm:col-span-2">
          <input dir="ltr" value={c.code} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} className="field num text-start tracking-wider" placeholder="WEEKEND10" data-autofocus />
        </Field>
        <Field label={tx('النوع', 'Type')}>
          <select value={c.type} onChange={(e) => setC({ ...c, type: e.target.value as CouponType })} className="field">
            <option value="percent">{tx('نسبة خصم', 'Percent off')}</option>
            <option value="amount">{tx('مبلغ ثابت', 'Fixed amount')}</option>
            <option value="delivery">{tx('توصيل مجاني', 'Free delivery')}</option>
          </select>
        </Field>
        {c.type !== 'delivery' && (
          <Field label={c.type === 'percent' ? tx('النسبة %', 'Percent %') : tx('المبلغ', 'Amount')}>
            <input type="number" min={1} value={c.value} onChange={(e) => setC({ ...c, value: +e.target.value })} className="field num" />
          </Field>
        )}
        <Field label={tx('أقل طلب', 'Minimum order')}><input type="number" min={0} value={c.min} onChange={(e) => setC({ ...c, min: +e.target.value })} className="field num" /></Field>
        <Field label={tx('عدد مرات الاستخدام', 'Usage limit')}><input type="number" min={0} value={c.limit} onChange={(e) => setC({ ...c, limit: +e.target.value })} className="field num" /></Field>
        <Field label={tx('صالح لمدة (أيام)', 'Valid for (days)')}><input type="number" min={1} value={c.days} onChange={(e) => setC({ ...c, days: +e.target.value })} className="field num" /></Field>
        <label className="flex items-center gap-2.5 self-end pb-3 text-small text-muted">
          <input type="checkbox" checked={c.first} onChange={(e) => setC({ ...c, first: e.target.checked })} className="h-4 w-4 accent-[rgb(var(--brand))]" />
          {tx('لأول طلب بس', 'First order only')}
        </label>
      </div>
      <p className="mt-4 rounded-xl bg-promo-soft px-4 py-3 text-small text-promo-ink">
        {tx('العميل هيشوف:', 'Customers see:')} <b>{tx(label.ar, label.en)}</b> · {tx('مثال: طلب', 'e.g. an order of')} <bdi className="num">{money(Math.max(c.min, 500))}</bdi>
      </p>
    </Modal>
  );
}

export default function PromotionsView() {
  const { tx, nm, money, dayLabel, clock } = useLang();
  const store = useStore();
  const toast = useToast();
  const { edit } = useCan('promotions');
  const [tab, setTab] = useState<'flash' | 'coupons'>('flash');
  const [flashOpen, setFlashOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);

  const stateText = { live: tx('شغّال', 'Live'), scheduled: tx('متجدول', 'Scheduled'), ended: tx('خلص', 'Ended'), paused: tx('متوقف', 'Paused') };
  const order = { live: 0, scheduled: 1, paused: 2, ended: 3 };
  const flash = [...(store.s.flash ?? [])].sort((a, b) => order[flashState(a, store.now)] - order[flashState(b, store.now)] || b.createdAt - a.createdAt);

  return (
    <Guard m="promotions">
      <PageHead
        title={tx('العروض', 'Promotions')}
        sub={tx('أي عرض بتعمله هنا بيظهر في المتجر على طول.', 'Anything you launch here appears in the store immediately.')}
        actions={
          <>
            <Segmented id="promo" size="sm" value={tab} onChange={setTab} options={[{ value: 'flash', label: tx('عروض سريعة', 'Flash sales') }, { value: 'coupons', label: tx('كوبونات', 'Coupons') }]} />
            {edit && (
              <button type="button" onClick={() => (tab === 'flash' ? setFlashOpen(true) : setCouponOpen(true))} className="btn-promo h-10 px-4 text-small">
                <Plus size={16} /> {tab === 'flash' ? tx('عرض سريع', 'Flash sale') : tx('كوبون', 'Coupon')}
              </button>
            )}
          </>
        }
      />

      {tab === 'flash' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {flash.map((f) => {
            const st = flashState(f, store.now);
            const items = f.pids.map((id) => store.productById(id)).filter(Boolean);
            return (
              <article key={f.id} className={cn('rounded-2xl border bg-surface p-5', st === 'live' ? 'border-promo/60 shadow-[0_0_0_1px_rgb(var(--promo)/0.35)]' : 'border-line', st === 'ended' && 'opacity-70')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={st === 'live' ? 'promo' : st === 'scheduled' ? 'info' : 'neutral'} dot>{stateText[st]}</Badge>
                      <Badge tone="neutral"><bdi className="ltr">-{f.percent}%</bdi></Badge>
                    </div>
                    <h3 className="mt-2 font-display text-[1.15rem] text-ink">{nm(f.title)}</h3>
                    <p className="mt-0.5 text-caption text-subtle">
                      {dayLabel(f.startsAt)} <bdi className="num">{clock(f.startsAt)}</bdi> → {dayLabel(f.endsAt)} <bdi className="num">{clock(f.endsAt)}</bdi>
                    </p>
                  </div>
                  {st === 'live' && (
                    <div className="text-end">
                      <span className="block text-micro text-subtle">{tx('فاضل', 'Ends in')}</span>
                      <Countdown compact to={f.endsAt} className="text-small font-semibold text-promo-ink" />
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {items.map((p) => (
                    <span key={p!.id} className="flex items-center gap-2 rounded-full border border-line py-1 pe-3 ps-1 text-caption text-ink">
                      <span className="tile h-6 w-6 rounded-full"><Img src={p!.img} alt="" /></span>
                      {nm(p!.name)}
                      <span className="num text-promo-ink">{money(Math.round(p!.variants[0].price * (1 - f.percent / 100)))}</span>
                    </span>
                  ))}
                </div>
                {edit && st !== 'ended' && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        store.upsertFlash({ ...f, active: !f.active });
                        toast(f.active ? tx('العرض اتوقف واتشال من المتجر', 'Sale paused and removed from the store') : tx('العرض رجع شغّال', 'Sale resumed'));
                      }}
                      className="btn-line h-9 px-3 text-caption"
                    >
                      {f.active ? <Pause size={13} /> : <Play size={13} />} {f.active ? tx('وقّف', 'Pause') : tx('شغّل', 'Resume')}
                    </button>
                    {st === 'live' && (
                      <button type="button" onClick={() => { store.upsertFlash({ ...f, endsAt: Date.now() }); toast(tx('العرض خلص', 'Sale ended')); }} className="btn-line h-9 px-3 text-caption">
                        <Square size={12} /> {tx('خلّصه دلوقتي', 'End now')}
                      </button>
                    )}
                    <button type="button" onClick={() => { if (window.confirm(tx('تمسح العرض ده؟', 'Delete this sale?'))) store.deleteFlash(f.id); }} className="btn-ghost ms-auto h-9 px-3 text-caption text-alert">
                      <Trash2 size={13} /> {tx('امسح', 'Delete')}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface">
          <Table
            head={
              <>
                <th className={th}>{tx('الكود', 'Code')}</th>
                <th className={th}>{tx('الخصم', 'Offer')}</th>
                <th className={th}>{tx('الاستخدام', 'Usage')}</th>
                <th className={th}>{tx('ينتهي', 'Expires')}</th>
                <th className={cn(th, 'text-end')}>{tx('شغّال', 'Active')}</th>
              </>
            }
          >
            {(store.s.coupons ?? []).map((c) => {
              const expired = !!c.expiresAt && c.expiresAt < store.now;
              const used = c.limit ? Math.min(100, (c.used / c.limit) * 100) : null;
              return (
                <tr key={c.code} className={cn(!c.active || expired ? 'opacity-60' : '')}>
                  <td className={td}>
                    <span className="inline-flex items-center gap-2 rounded-lg border border-dashed border-promo/60 bg-promo-soft px-2.5 py-1 font-semibold text-promo-ink">
                      <Ticket size={13} /> <Iso>{c.code}</Iso>
                    </span>
                    {c.firstOrderOnly && <span className="ms-2 text-caption text-subtle">{tx('أول طلب', 'first order')}</span>}
                  </td>
                  <td className={td}>{nm(c.label)}</td>
                  <td className={td}>
                    <span className="num font-semibold">{c.used}</span>
                    {c.limit ? <span className="num text-subtle"> / {c.limit}</span> : <span className="text-subtle"> · {tx('مفتوح', 'unlimited')}</span>}
                    {used != null && (
                      <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-raised">
                        <div className={cn('h-full rounded-full', used >= 100 ? 'bg-alert' : 'bg-brand/70')} style={{ width: `${used}%` }} />
                      </div>
                    )}
                  </td>
                  <td className={cn(td, expired ? 'text-alert' : 'text-muted')}>{c.expiresAt ? (expired ? tx('انتهى', 'Expired') : dayLabel(c.expiresAt)) : '—'}</td>
                  <td className={cn(td, 'text-end')}>
                    <Switch on={c.active} disabled={!edit} label={tx('شغّال', 'Active')} onChange={(v) => { store.upsertCoupon({ ...c, active: v }); toast(v ? tx(`${c.code} شغّال`, `${c.code} on`) : tx(`${c.code} اتوقف`, `${c.code} paused`)); }} />
                  </td>
                </tr>
              );
            })}
          </Table>
        </div>
      )}

      {flashOpen && <FlashModal onClose={() => setFlashOpen(false)} />}
      {couponOpen && <CouponModal onClose={() => setCouponOpen(false)} />}
    </Guard>
  );
}
