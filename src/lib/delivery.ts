import type { Lang } from '@/lib/lang';
import type { Address, Order, Slot, State, Zone } from '@/store/types';
import { DAY, isoDay, startOfDay } from '@/lib/utils';

/** Orders close 45 minutes before a slot starts. */
export const CUTOFF = 45;
export const EXPRESS_HOURS: [number, number] = [8 * 60, 22 * 60];

const h12 = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  const mm = m % 60;
  const hh = h % 12 === 0 ? 12 : h % 12;
  return mm ? `${hh}:${String(mm).padStart(2, '0')}` : String(hh);
};
const suffix = (m: number, lang: Lang) => (Math.floor(m / 60) % 24 < 12 ? (lang === 'ar' ? 'ص' : 'am') : lang === 'ar' ? 'م' : 'pm');

/** "5–7 م" · "11 ص – 1 م" · "5–7 pm". Arabic keeps the digits in an LTR isolate so the
    am/pm word stays after the numbers in reading order. */
export function slotLabel(s: Pick<Slot, 'start' | 'end'>, lang: Lang) {
  const a = suffix(s.start, lang);
  const b = suffix(s.end, lang);
  const iso = (x: string) => (lang === 'ar' ? `⁦${x}⁩` : x);
  return a === b ? `${iso(`${h12(s.start)}–${h12(s.end)}`)} ${b}` : `${iso(h12(s.start))} ${a} – ${iso(h12(s.end))} ${b}`;
}

export type SlotState = 'open' | 'full' | 'passed' | 'off';
export function slotState(st: State, day: string, s: Slot, now = Date.now()): { state: SlotState; left: number } {
  const load = st.slotLoad[`${day}|${s.id}`] ?? 0;
  const left = Math.max(0, s.capacity - load);
  if (!s.active) return { state: 'off', left };
  const startAt = new Date(`${day}T00:00:00`).getTime() + s.start * 60000;
  if (now > startAt - CUTOFF * 60000) return { state: 'passed', left };
  if (left <= 0) return { state: 'full', left };
  return { state: 'open', left };
}

export function expressOpen(zone: Zone | undefined, now = Date.now()) {
  if (!zone || !zone.active || !zone.express) return false;
  const m = Math.round((now - startOfDay(now)) / 60000);
  return m >= EXPRESS_HOURS[0] && m <= EXPRESS_HOURS[1];
}

export const nextDays = (n: number, now = Date.now()) => Array.from({ length: n }, (_, i) => isoDay(startOfDay(now) + i * DAY + 3600000));

/** First bookable slot from now on (today or the next days). */
export function nextSlot(st: State, now = Date.now()) {
  for (const day of nextDays(3, now)) {
    for (const s of st.slots) if (slotState(st, day, s, now).state === 'open') return { day, slot: s };
  }
  return null;
}

/** Window the customer expects the order in, as [from, to] timestamps. */
export function etaWindow(o: Order, zone: Zone | undefined, slots: Slot[]): [number, number] {
  if (o.slot === 'express') {
    const eta = (zone?.eta ?? 45) * 60000;
    return [o.createdAt + eta - 10 * 60000, o.createdAt + eta + 5 * 60000];
  }
  const s = slots.find((x) => x.id === o.slot);
  const base = new Date(`${o.day}T00:00:00`).getTime();
  return s ? [base + s.start * 60000, base + s.end * 60000] : [o.createdAt, o.createdAt + 2 * 3600000];
}

export function addressLine(a: Address, lang: Lang) {
  if (lang === 'en' && a.en) return a.en;
  const parts = [a.street, a.building && (lang === 'ar' ? `عمارة ${a.building}` : `Bldg ${a.building}`), a.floor && (lang === 'ar' ? `دور ${a.floor}` : `Floor ${a.floor}`), a.apt && a.apt !== '—' && (lang === 'ar' ? `شقة ${a.apt}` : `Apt ${a.apt}`)];
  return [a.area, ...parts].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');
}
