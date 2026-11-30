'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Banknote, Check, Copy, CreditCard, Home, Lock, MapPin, Plus, ShieldCheck, ShoppingBasket, Smartphone, Zap } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Address, PayMethod } from '@/store/types';
import { addressLine, expressOpen, nextDays, slotLabel, slotState } from '@/lib/delivery';
import { EXPRESS_EXTRA } from '@/lib/pricing';
import { Empty, Img, Iso } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { CouponField, TotalsRows } from './CartDrawer';
import { cn } from '@/lib/utils';

function Step({ n, title, children, done }: { n: number; title: string; children: ReactNode; done?: boolean }) {
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="mb-5 flex items-center gap-3 font-display text-[1.2rem] text-ink">
        <span className={cn('num flex h-8 w-8 items-center justify-center rounded-full text-small font-bold', done ? 'bg-brand text-brand-ink' : 'bg-raised text-muted')}>{done ? <Check size={15} strokeWidth={3} /> : n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

const Err = ({ show, children }: { show: boolean; children: ReactNode }) => (show ? <p className="mt-1.5 text-caption font-medium text-alert">{children}</p> : null);

export default function CheckoutView() {
  const { tx, nm, money, lang, dayLabel } = useLang();
  const store = useStore();
  const router = useRouter();
  const toast = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [addrId, setAddrId] = useState<string>('new');
  const [form, setForm] = useState<Address>({ zone: '', area: '', street: '', building: '', floor: '', apt: '', notes: '' });
  const [save, setSave] = useState(true);
  const [day, setDay] = useState('');
  const [slot, setSlot] = useState('');
  const [method, setMethod] = useState<PayMethod>('cod');
  const [card, setCard] = useState({ number: '', exp: '', cvc: '', holder: '' });
  const [tried, setTried] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [inited, setInited] = useState(false);

  // Prefill from the signed-in demo shopper once the store has loaded.
  useEffect(() => {
    if (!store.ready || inited) return;
    setName(nm(store.me.name));
    setPhone(store.me.phone);
    const saved = store.s.addresses.find((a) => a.zone === store.me.zone) ?? store.s.addresses[0];
    if (saved) setAddrId(saved.id);
    setForm((f) => ({ ...f, zone: store.me.zone }));
    setDay(nextDays(1, store.now)[0]);
    setInited(true);
  }, [store.ready, inited, store.me, store.s.addresses, store.now, nm]);

  const saved = store.s.addresses?.find((a) => a.id === addrId);
  const address: Address = saved ? { zone: saved.zone, area: saved.area, street: saved.street, building: saved.building, floor: saved.floor, apt: saved.apt, notes: form.notes, en: saved.en } : form;
  const zone = store.zoneById(address.zone);
  const days = nextDays(3, store.now);
  const canExpress = expressOpen(zone, store.now);
  const express = slot === 'express';
  const t = store.quote(address.zone, express);
  const items = store.cartItems.filter((i) => i.max > 0);

  // Drop a chosen slot that stops being valid (full, passed, express closed).
  useEffect(() => {
    if (!slot || !store.ready) return;
    if (slot === 'express' ? !canExpress : (() => { const s = store.slotById(slot); return !s || slotState(store.s, day, s, store.now).state !== 'open'; })()) setSlot('');
  }, [slot, day, canExpress, store]);

  const digits = card.number.replace(/\D/g, '');
  const errors = useMemo(() => {
    const e: Record<string, boolean> = {};
    if (name.trim().length < 3) e.name = true;
    if (!/^01[0125]\d{8}$/.test(phone.replace(/\s+/g, ''))) e.phone = true;
    if (!saved) {
      if (!form.zone) e.zone = true;
      if (!form.area.trim()) e.area = true;
      if (!form.street.trim()) e.street = true;
      if (!form.building.trim()) e.building = true;
    }
    if (!slot) e.slot = true;
    if (method === 'card') {
      if (digits.length !== 16) e.cardNumber = true;
      const [mm, yy] = card.exp.split('/').map((x) => parseInt(x, 10));
      const expOk = mm >= 1 && mm <= 12 && yy >= 0 && new Date(2000 + yy, mm, 1).getTime() > Date.now();
      if (!expOk) e.cardExp = true;
      if (!/^\d{3}$/.test(card.cvc)) e.cardCvc = true;
    }
    if (zone && t.subtotal < zone.min) e.min = true;
    if (zone && !zone.active) e.zoneOff = true;
    return e;
  }, [name, phone, saved, form, slot, method, digits, card, zone, t.subtotal]);
  const valid = Object.keys(errors).length === 0 && items.length > 0;

  const place = () => {
    setTried(true);
    if (!valid) {
      toast(tx('في بيانات ناقصة', 'Some details are missing'), { tone: 'alert', sub: tx('راجع الخانات اللي باللون الأحمر.', 'Check the fields marked in red.') });
      return;
    }
    setPlacing(true);
    setTimeout(() => {
      const o = store.placeOrder({
        name,
        phone,
        address,
        day: express ? days[0] : day,
        slot,
        method,
        last4: method === 'card' ? digits.slice(-4) : undefined,
        saveAddress: !saved && save,
      });
      router.push(`/track/${o.id}?new=1`);
    }, method === 'card' ? 1100 : 500);
  };

  if (!store.ready) return <div className="wrap min-h-[60vh] pt-10"><div className="skeleton h-10 w-64" /></div>;
  if (!items.length && !placing) {
    return (
      <div className="wrap pt-10">
        <Empty
          icon={<ShoppingBasket size={24} />}
          title={tx('السلة فاضية', 'Your basket is empty')}
          sub={tx('ضيف كام حاجة وارجع هنا عشان تكمّل الطلب.', 'Add a few things, then come back to check out.')}
          action={<Link href="/shop" className="btn-brand h-11 px-6 text-small">{tx('تسوّق دلوقتي', 'Start shopping')}</Link>}
        />
      </div>
    );
  }

  const fieldErr = (k: string) => tried && errors[k];
  const pay: { id: PayMethod; Icon: typeof Banknote; t: string; s: string }[] = [
    { id: 'cod', Icon: Banknote, t: tx('كاش عند الاستلام', 'Cash on delivery'), s: tx('ادفع للمندوب لما الطلب يوصل.', 'Pay the courier when it arrives.') },
    { id: 'instapay', Icon: Smartphone, t: 'InstaPay', s: tx('حوّل من تطبيق البنك بعد تأكيد الطلب.', 'Transfer from your bank app after we confirm.') },
    { id: 'card', Icon: CreditCard, t: tx('كارت بنكي', 'Bank card'), s: tx('فيزا أو ماستركارد أو ميزة.', 'Visa, Mastercard or Meeza.') },
  ];

  return (
    <div className="wrap pt-6 lg:pt-10">
      <h1 className="font-display text-[clamp(1.8rem,3.4vw,2.5rem)] text-ink">{tx('إتمام الطلب', 'Checkout')}</h1>
      <p className="mt-1 flex items-center gap-1.5 text-small text-muted">
        <Lock size={13} /> {tx('ديمو آمن — مفيش أي فلوس هتتحرك.', 'Safe demo — no money will move.')}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
        <div className="space-y-5">
          {/* 1. Address */}
          <Step n={1} title={tx('هنوصّل فين؟', 'Where to?')} done={!errors.name && !errors.phone && (saved ? true : !errors.area && !errors.street && !errors.building)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">{tx('الاسم', 'Full name')}</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={cn('field', fieldErr('name') && 'border-alert')} autoComplete="name" />
                <Err show={!!fieldErr('name')}>{tx('اكتب اسمك.', 'Enter your name.')}</Err>
              </div>
              <div>
                <label className="label" htmlFor="phone">{tx('رقم الموبايل', 'Mobile number')}</label>
                <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" dir="ltr" className={cn('field text-start', fieldErr('phone') && 'border-alert')} placeholder="01xxxxxxxxx" autoComplete="tel" />
                <Err show={!!fieldErr('phone')}>{tx('رقم مصري من ١١ رقم يبدأ بـ 01.', 'An 11-digit Egyptian number starting 01.')}</Err>
              </div>
            </div>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {store.s.addresses.map((a) => {
                const z = store.zoneById(a.zone);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAddrId(a.id)}
                    className={cn('flex items-start gap-3 rounded-2xl border p-4 text-start transition-colors', addrId === a.id ? 'border-brand bg-mint/40 shadow-[0_0_0_1px_rgb(var(--brand))]' : 'border-line hover:border-ink')}
                  >
                    <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', addrId === a.id ? 'bg-brand text-brand-ink' : 'bg-raised text-muted')}>
                      {a.id === 'addr-home' ? <Home size={16} /> : <MapPin size={16} />}
                    </span>
                    <span className="min-w-0">
                      <b className="block text-small font-semibold text-ink">
                        {nm(a.label)} <span className="font-normal text-subtle">· {z ? nm(z.name) : ''}</span>
                      </b>
                      <span className="mt-0.5 block text-caption leading-relaxed text-muted">{addressLine(a, lang)}</span>
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setAddrId('new')}
                className={cn('flex items-center gap-3 rounded-2xl border border-dashed p-4 text-start transition-colors', addrId === 'new' ? 'border-brand bg-mint/40' : 'border-line-strong hover:border-ink')}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-raised text-muted">
                  <Plus size={16} />
                </span>
                <b className="text-small font-semibold text-ink">{tx('عنوان جديد', 'New address')}</b>
              </button>
            </div>

            {!saved && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="zone">{tx('المنطقة', 'Area')}</label>
                  <select id="zone" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className={cn('field', fieldErr('zone') && 'border-alert')}>
                    <option value="">{tx('اختار…', 'Choose…')}</option>
                    {store.s.zones.filter((z) => z.active).map((z) => (
                      <option key={z.id} value={z.id}>{nm(z.name)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="area">{tx('الحي / الكمبوند', 'District / compound')}</label>
                  <input id="area" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className={cn('field', fieldErr('area') && 'border-alert')} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="street">{tx('الشارع', 'Street')}</label>
                  <input id="street" value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} className={cn('field', fieldErr('street') && 'border-alert')} />
                </div>
                <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                  <div>
                    <label className="label" htmlFor="bldg">{tx('عمارة', 'Building')}</label>
                    <input id="bldg" value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} className={cn('field', fieldErr('building') && 'border-alert')} />
                  </div>
                  <div>
                    <label className="label" htmlFor="floor">{tx('دور', 'Floor')}</label>
                    <input id="floor" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} className="field" />
                  </div>
                  <div>
                    <label className="label" htmlFor="apt">{tx('شقة', 'Apt')}</label>
                    <input id="apt" value={form.apt} onChange={(e) => setForm({ ...form, apt: e.target.value })} className="field" />
                  </div>
                </div>
                <label className="flex items-center gap-2.5 text-small text-muted sm:col-span-2">
                  <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--brand))]" />
                  {tx('احفظ العنوان ده للمرة الجاية', 'Save this address for next time')}
                </label>
              </div>
            )}
            <div className="mt-4">
              <label className="label" htmlFor="notes">{tx('ملاحظة للمندوب (اختياري)', 'Note for the courier (optional)')}</label>
              <input id="notes" value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="field" placeholder={tx('مثلاً: كلّمني قبل ما توصل', 'e.g. call me when you’re close')} />
            </div>
            {errors.zoneOff && <p className="mt-3 text-small text-alert">{tx('لسه مش بنوصّل للمنطقة دي.', 'We don’t deliver to this area yet.')}</p>}
          </Step>

          {/* 2. Time */}
          <Step n={2} title={tx('إمتى يوصلك؟', 'When should it arrive?')} done={!!slot}>
            {canExpress && (
              <button
                type="button"
                onClick={() => setSlot('express')}
                className={cn('mb-5 flex w-full items-center gap-4 rounded-2xl border p-4 text-start transition-colors', express ? 'border-brand bg-mint/40 shadow-[0_0_0_1px_rgb(var(--brand))]' : 'border-line hover:border-ink')}
              >
                <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', express ? 'bg-brand text-brand-ink' : 'bg-raised text-ink')}>
                  <Zap size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-small font-semibold text-ink">{tx('توصيل سريع', 'Express')}</b>
                  <span className="text-caption text-muted">{tx(`خلال ${zone?.eta ?? 45} دقيقة تقريباً`, `In about ${zone?.eta ?? 45} minutes`)}</span>
                </span>
                <span className="num text-small font-semibold text-ink">+{money(EXPRESS_EXTRA)}</span>
              </button>
            )}
            <div className="mb-4 flex gap-2">
              {days.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDay(d);
                    if (slot !== 'express') setSlot('');
                  }}
                  className={cn('rounded-full border px-4 py-2 text-small font-medium transition-colors', day === d ? 'border-ink bg-ink text-surface' : 'border-line text-muted hover:border-ink hover:text-ink')}
                >
                  {dayLabel(new Date(`${d}T12:00:00`).getTime())}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {store.s.slots.map((s) => {
                const st = slotState(store.s, day, s, store.now);
                if (st.state === 'off') return null;
                const on = slot === s.id;
                const disabled = st.state !== 'open';
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSlot(s.id)}
                    className={cn(
                      'rounded-xl border px-3 py-3 text-start transition-colors disabled:cursor-not-allowed',
                      on ? 'border-brand bg-mint/40 shadow-[0_0_0_1px_rgb(var(--brand))]' : disabled ? 'border-line bg-raised/60' : 'border-line hover:border-ink',
                    )}
                  >
                    <b className={cn('num block text-small font-semibold', disabled ? 'text-subtle' : 'text-ink')}>{slotLabel(s, lang)}</b>
                    <span className={cn('mt-0.5 block text-caption', st.state === 'full' ? 'text-alert' : st.left <= 3 && st.state === 'open' ? 'text-alert' : 'text-subtle')}>
                      {st.state === 'passed' ? tx('الوقت عدّى', 'Closed') : st.state === 'full' ? tx('كامل العدد', 'Full') : st.left <= 3 ? tx(st.left === 1 ? 'فاضل مكان واحد' : st.left === 2 ? 'فاضل مكانين' : `فاضل ${st.left} أماكن`, st.left === 1 ? '1 spot left' : `${st.left} spots left`) : tx('متاح', 'Available')}
                    </span>
                  </button>
                );
              })}
            </div>
            <Err show={!!fieldErr('slot')}>{tx('اختار ميعاد التوصيل.', 'Pick a delivery time.')}</Err>
          </Step>

          {/* 3. Payment */}
          <Step n={3} title={tx('هتدفع إزاي؟', 'How will you pay?')} done={tried && !errors.cardNumber && !errors.cardExp && !errors.cardCvc}>
            <div className="grid gap-2.5">
              {pay.map((m) => (
                <div key={m.id} className={cn('rounded-2xl border transition-colors', method === m.id ? 'border-brand bg-surface shadow-[0_0_0_1px_rgb(var(--brand))]' : 'border-line')}>
                  <button type="button" onClick={() => setMethod(m.id)} className="flex w-full items-center gap-4 p-4 text-start">
                    <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', method === m.id ? 'border-brand' : 'border-line-strong')}>
                      {method === m.id && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
                    </span>
                    <m.Icon size={20} className="shrink-0 text-muted" />
                    <span className="min-w-0">
                      <b className="block text-small font-semibold text-ink">{m.t}</b>
                      <span className="text-caption text-muted">{m.s}</span>
                    </span>
                  </button>
                  {method === 'instapay' && m.id === 'instapay' && (
                    <div className="mx-4 mb-4 flex items-center justify-between gap-3 rounded-xl bg-raised px-4 py-3">
                      <span className="min-w-0">
                        <span className="block text-caption text-subtle">{tx('حوّل على', 'Send to')}</span>
                        <Iso className="font-semibold text-ink">{BRAND.instapay}</Iso>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(BRAND.instapay).catch(() => {});
                          toast(tx('اتنسخ', 'Copied'));
                        }}
                        className="btn-line h-9 px-3 text-caption"
                      >
                        <Copy size={13} /> {tx('انسخ', 'Copy')}
                      </button>
                    </div>
                  )}
                  {method === 'card' && m.id === 'card' && (
                    <div className="space-y-3 px-4 pb-4">
                      <div className="flex items-center gap-2 rounded-lg bg-info-soft px-3 py-2 text-caption text-info">
                        <ShieldCheck size={14} /> {tx('ديمو: اكتب أي ١٦ رقم. مفيش خصم حقيقي ومش بنحفظ غير آخر ٤ أرقام.', 'Demo: any 16 digits work. Nothing is charged and only the last 4 digits are kept.')}
                      </div>
                      <div>
                        <input
                          value={card.number}
                          onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') })}
                          inputMode="numeric"
                          dir="ltr"
                          placeholder="0000 0000 0000 0000"
                          className={cn('field num text-start', fieldErr('cardNumber') && 'border-alert')}
                          aria-label={tx('رقم الكارت', 'Card number')}
                          autoComplete="off"
                        />
                        <Err show={!!fieldErr('cardNumber')}>{tx('رقم الكارت ١٦ رقم.', 'Card number has 16 digits.')}</Err>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <input
                            value={card.exp}
                            onChange={(e) => {
                              const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                              setCard({ ...card, exp: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
                            }}
                            inputMode="numeric"
                            dir="ltr"
                            placeholder="MM/YY"
                            className={cn('field num text-start', fieldErr('cardExp') && 'border-alert')}
                            aria-label={tx('تاريخ الانتهاء', 'Expiry')}
                            autoComplete="off"
                          />
                          <Err show={!!fieldErr('cardExp')}>{tx('تاريخ مش صالح.', 'Invalid date.')}</Err>
                        </div>
                        <div>
                          <input
                            value={card.cvc}
                            onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                            inputMode="numeric"
                            dir="ltr"
                            placeholder="CVC"
                            className={cn('field num text-start', fieldErr('cardCvc') && 'border-alert')}
                            aria-label="CVC"
                            autoComplete="off"
                          />
                          <Err show={!!fieldErr('cardCvc')}>{tx('٣ أرقام.', '3 digits.')}</Err>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Step>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-[150px] lg:self-start">
          <div className="card p-5 sm:p-6">
            <h2 className="font-display text-[1.15rem] text-ink">{tx('ملخص الطلب', 'Order summary')}</h2>
            <ul className="mt-4 space-y-3">
              {items.slice(0, 4).map((i) => (
                <li key={i.line.key} className="flex items-center gap-3">
                  <span className="tile relative h-12 w-12 shrink-0 overflow-visible rounded-xl">
                    <Img src={i.p.img} alt="" className="rounded-xl" />
                    <span className="num absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-micro font-bold text-surface">{Math.min(i.line.qty, i.max)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-small font-medium text-ink">{nm(i.p.name)}</b>
                    <span className="text-caption text-subtle">{nm(i.v.label)}</span>
                  </span>
                  <span className="num text-small font-medium text-ink">{money(i.price.price * Math.min(i.line.qty, i.max))}</span>
                </li>
              ))}
            </ul>
            {items.length > 4 && (
              <button type="button" onClick={() => store.setCartOpen(true)} className="mt-3 text-caption font-semibold text-brand hover:underline">
                {tx(`+ ${items.length - 4} منتجات تانية`, `+ ${items.length - 4} more items`)}
              </button>
            )}
            <div className="dash my-5" />
            <CouponField />
            <TotalsRows t={t} className="mt-5" />
            {errors.min && zone && (
              <p className="mt-4 rounded-xl bg-alert-soft px-3.5 py-2.5 text-caption font-medium text-alert">
                {tx(`أقل طلب لـ${nm(zone.name)} هو ${money(zone.min)}.`, `Minimum order for ${nm(zone.name)} is ${money(zone.min)}.`)}
              </p>
            )}
            <button type="button" onClick={place} disabled={placing} className="btn-brand mt-5 h-[52px] w-full text-body">
              {placing ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-ink/30 border-t-brand-ink" />
                  {method === 'card' ? tx('بنأكد الدفع…', 'Confirming payment…') : tx('بنبعت طلبك…', 'Placing your order…')}
                </span>
              ) : (
                <>
                  {method === 'card' ? tx('ادفع واطلب', 'Pay & place order') : tx('أكّد الطلب', 'Place order')} · <bdi className="num">{money(t.total)}</bdi>
                </>
              )}
            </button>
            {slot && (
              <p className="mt-3 text-center text-caption text-subtle">
                {express
                  ? tx(`يوصلك خلال ${zone?.eta ?? 45} دقيقة تقريباً`, `Arrives in about ${zone?.eta ?? 45} minutes`)
                  : (() => {
                      const s = store.slotById(slot);
                      return s ? `${tx('يوصلك', 'Arrives')} ${dayLabel(new Date(`${day}T12:00:00`).getTime())} ` : '';
                    })()}
                {!express && store.slotById(slot) && <bdi className="num">{slotLabel(store.slotById(slot)!, lang)}</bdi>}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
