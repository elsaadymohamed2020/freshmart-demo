import type { CatId, Order, PayMethod, Product } from '@/store/types';
import { DAY, isoDay, rng, startOfDay } from '@/lib/utils';

/* ==================== Sales history ====================
   Daily aggregates for the 90 days before today, generated deterministically per date
   (same numbers on every load). Today always comes from the live orders in the store. */

export type DayStat = {
  t: number;
  iso: string;
  orders: number;
  revenue: number;
  cancelled: number;
  newCustomers: number;
  byCat: Record<CatId, number>;
  byZone: Record<string, number>;
  byPay: Record<PayMethod, number>;
  byHour: number[];
};

export const HOUR_W = [0, 0, 0, 0, 0, 0, 0.2, 0.6, 1.6, 3.2, 4.6, 5.4, 5.0, 4.2, 3.6, 3.4, 3.8, 4.9, 5.8, 6.2, 5.1, 3.6, 2.0, 0.8];
const HOUR_SUM = HOUR_W.reduce((a, b) => a + b, 0);
export const CAT_SHARE: Record<CatId, number> = { fruits: 0.16, vegetables: 0.2, dairy: 0.14, bakery: 0.07, meat: 0.21, pantry: 0.12, dates: 0.05, drinks: 0.05 };
const ZONE_W: Record<string, number> = { 'new-cairo': 0.24, maadi: 0.14, zayed: 0.12, october: 0.08, heliopolis: 0.13, 'nasr-city': 0.13, zamalek: 0.07, mohandessin: 0.09 };
const WEEKDAY = [0.95, 0.92, 0.94, 1.0, 1.18, 1.25, 1.08]; // Sun..Sat

/** Share of a day's orders placed by a given minute of the day. */
export function cumShare(minute: number) {
  let s = 0;
  for (let h = 0; h < 24; h++) {
    const from = h * 60;
    if (minute >= from + 60) s += HOUR_W[h];
    else if (minute > from) s += HOUR_W[h] * ((minute - from) / 60);
  }
  return s / HOUR_SUM;
}

const cache = new Map<string, DayStat>();
function dayStat(t: number, daysAgo: number): DayStat {
  const iso = isoDay(t);
  const hit = cache.get(iso);
  if (hit) return hit;
  const r = rng(`day-${iso}`);
  const trend = 1 + (90 - daysAgo) * 0.0032;
  const orders = Math.round(58 * WEEKDAY[new Date(t).getDay()] * trend * (0.9 + r() * 0.2));
  const avg = 640 + r() * 90;
  const revenue = Math.round(orders * avg);
  const byCat = {} as Record<CatId, number>;
  let left = revenue;
  const cats = Object.keys(CAT_SHARE) as CatId[];
  cats.forEach((c, i) => {
    const v = i === cats.length - 1 ? left : Math.round(revenue * CAT_SHARE[c] * (0.88 + r() * 0.24));
    byCat[c] = Math.max(0, v);
    left -= v;
  });
  const byZone: Record<string, number> = {};
  Object.entries(ZONE_W).forEach(([z, w]) => (byZone[z] = Math.round(orders * w * (0.85 + r() * 0.3))));
  const cod = Math.round(orders * (0.52 + r() * 0.08));
  const card = Math.round(orders * (0.22 + r() * 0.06));
  const byPay = { cod, card, instapay: Math.max(0, orders - cod - card) };
  const byHour = HOUR_W.map((w) => Math.round((orders * w) / HOUR_SUM));
  const stat: DayStat = { t, iso, orders, revenue, cancelled: Math.round(orders * (0.02 + r() * 0.025)), newCustomers: Math.round(orders * (0.12 + r() * 0.06)), byCat, byZone, byPay, byHour };
  cache.set(iso, stat);
  return stat;
}

/** The `days` full days before today, oldest first. */
export function history(days: number, now = Date.now()): DayStat[] {
  const sod = startOfDay(now);
  return Array.from({ length: days }, (_, i) => {
    const ago = days - i;
    return dayStat(sod - ago * DAY + 12 * 3600000, ago);
  }).map((d) => ({ ...d, t: startOfDay(d.t) }));
}

/** Today's live numbers from orders in the store. */
export function today(orders: Order[], now = Date.now()) {
  const sod = startOfDay(now);
  const list = orders.filter((o) => o.createdAt >= sod && o.createdAt <= now);
  const ok = list.filter((o) => o.status !== 'cancelled');
  const revenue = ok.reduce((a, o) => a + o.total, 0);
  return { list, ok, orders: ok.length, revenue, avg: ok.length ? revenue / ok.length : 0, cancelled: list.length - ok.length };
}

/** Estimated product sales over a set of days: category revenue split by popularity. */
export function productSales(days: DayStat[], products: Product[]) {
  const byCat = new Map<CatId, Product[]>();
  products.forEach((p) => byCat.set(p.cat, [...(byCat.get(p.cat) ?? []), p]));
  const out = new Map<string, { revenue: number; units: number }>();
  for (const [cat, list] of byCat) {
    const rev = days.reduce((a, d) => a + (d.byCat[cat] ?? 0), 0);
    const w = list.reduce((a, p) => a + p.reviews, 0) || 1;
    list.forEach((p) => {
      const r = (rev * p.reviews) / w;
      out.set(p.id, { revenue: Math.round(r), units: Math.round(r / (p.variants[0]?.price || 1)) });
    });
  }
  return out;
}
