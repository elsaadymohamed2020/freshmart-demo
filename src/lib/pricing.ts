import { BRAND } from '@/config/brand';
import type { Coupon, Customer, FlashSale, Order, Product, State, Zone } from '@/store/types';
import type { Variant } from '@/data/catalog';

export const isLive = (f: FlashSale, now = Date.now()) => f.active && f.startsAt <= now && now < f.endsAt;
export const flashState = (f: FlashSale, now = Date.now()): 'live' | 'scheduled' | 'ended' | 'paused' =>
  !f.active ? 'paused' : now < f.startsAt ? 'scheduled' : now >= f.endsAt ? 'ended' : 'live';

/** The best live flash sale covering a product, if any. */
export function flashFor(flash: FlashSale[], pid: string, now = Date.now()) {
  let best: FlashSale | undefined;
  for (const f of flash) if (isLive(f, now) && f.pids.includes(pid) && (!best || f.percent > best.percent)) best = f;
  return best;
}

export type Price = { price: number; was?: number; flash?: FlashSale; off?: number };
export function priceOf(p: Product, v: Variant, flash: FlashSale[], now = Date.now()): Price {
  const f = flashFor(flash, p.id, now);
  if (f) {
    const price = Math.round(v.price * (1 - f.percent / 100));
    const hasWas = !!v.was && v.was > v.price;
    const was = hasWas ? v.was! : v.price;
    return { price, was, flash: f, off: hasWas ? Math.round((1 - price / was) * 100) : f.percent };
  }
  if (v.was && v.was > v.price) return { price: v.price, was: v.was, off: Math.round((1 - v.price / v.was) * 100) };
  return { price: v.price };
}

export type CouponCheck = { ok: true; coupon: Coupon } | { ok: false; reason: 'invalid' | 'inactive' | 'expired' | 'limit' | 'min' | 'first'; coupon?: Coupon };
export function checkCoupon(code: string, s: State, subtotal: number, customerId: string, now = Date.now()): CouponCheck {
  const c = s.coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
  if (!c) return { ok: false, reason: 'invalid' };
  if (!c.active) return { ok: false, reason: 'inactive', coupon: c };
  if (c.expiresAt && c.expiresAt < now) return { ok: false, reason: 'expired', coupon: c };
  if (c.limit != null && c.used >= c.limit) return { ok: false, reason: 'limit', coupon: c };
  if (c.firstOrderOnly) {
    const cust = s.customers.find((x) => x.id === customerId);
    const has = (cust?.pastOrders ?? 0) > 0 || s.orders.some((o) => o.customerId === customerId && o.status !== 'cancelled');
    if (has) return { ok: false, reason: 'first', coupon: c };
  }
  if (subtotal < c.min) return { ok: false, reason: 'min', coupon: c };
  return { ok: true, coupon: c };
}

export const EXPRESS_EXTRA = 20;

export type Totals = { subtotal: number; savings: number; discount: number; delivery: number; express: number; total: number; freeDelivery: boolean; coupon?: Coupon; toFree: number };
export function totals(subtotal: number, savings: number, coupon: Coupon | undefined, zone: Zone | undefined, express: boolean): Totals {
  let discount = 0;
  let freeDelivery = subtotal >= BRAND.freeDeliveryOver;
  if (coupon) {
    if (coupon.type === 'percent') discount = Math.round((subtotal * coupon.value) / 100);
    else if (coupon.type === 'amount') discount = Math.min(coupon.value, subtotal);
    else freeDelivery = true;
  }
  const fee = zone?.fee ?? 25;
  const delivery = subtotal === 0 || freeDelivery ? 0 : fee;
  const ex = express ? EXPRESS_EXTRA : 0;
  return { subtotal, savings, discount, delivery, express: ex, total: Math.max(0, subtotal - discount + delivery + ex), freeDelivery, coupon, toFree: Math.max(0, BRAND.freeDeliveryOver - subtotal) };
}

/* ---------- customer stats (seeded history + live orders) ---------- */
export function customerStats(c: Customer, orders: Order[]) {
  const mine = orders.filter((o) => o.customerId === c.id && o.status !== 'cancelled');
  const liveSpent = mine.reduce((s, o) => s + o.total, 0);
  // Seeded "past" history already includes the seeded past orders of the demo shopper.
  const seededMine = c.id === 'c-me' ? mine.filter((o) => !o.user) : [];
  const orderCount = c.pastOrders + mine.length - seededMine.length;
  const spent = c.pastSpent + liveSpent - seededMine.reduce((s, o) => s + o.total, 0);
  const last = Math.max(c.lastOrderAt ?? 0, ...mine.map((o) => o.createdAt));
  return { orders: orderCount, spent, avg: orderCount ? spent / orderCount : 0, last: last || undefined };
}
