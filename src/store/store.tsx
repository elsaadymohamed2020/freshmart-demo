'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CART_KEY, STORE_KEY } from '@/config/brand';
import type { Variant } from '@/data/catalog';
import { checkCoupon, flashFor, isLive, priceOf, totals, type CouponCheck, type Price, type Totals } from '@/lib/pricing';
import { uid } from '@/lib/utils';
import { rebase, seedState, STATE_VERSION } from './seed';
import type {
  Access, Address, CartLine, Category, Coupon, Customer, FlashSale, Module, Order, OrderStatus, PayMethod, PayStatus, POStatus,
  Product, PurchaseOrder, Role, SavedAddress, Slot, Staff, State, StockMove, Supplier, Zone,
} from './types';

export * from './types';

/* ==================== One shared store ====================
   The storefront and the admin read and write the same state, saved in localStorage and
   synced live between open tabs through the `storage` event. "Reset demo" re-seeds it. */

type CartState = { lines: CartLine[]; coupon?: string };
export type CartItem = { line: CartLine; p: Product; v: Variant; price: Price; total: number; max: number };

export type CheckoutInput = {
  name: string;
  phone: string;
  address: Address;
  day: string;
  slot: string;
  method: PayMethod;
  last4?: string;
  ref?: string;
  note?: string;
  saveAddress?: boolean;
};

type Store = {
  ready: boolean;
  now: number;
  s: State;
  /* catalogue */
  products: Product[];
  categories: Category[];
  productById: (id: string) => Product | undefined;
  variantOf: (p: Product, vid: string) => Variant | undefined;
  price: (p: Product, v: Variant) => Price;
  liveFlash: FlashSale[];
  flashOf: (pid: string) => FlashSale | undefined;
  /* lookups */
  me: Customer;
  customerById: (id: string) => Customer | undefined;
  zoneById: (id: string) => Zone | undefined;
  staffById: (id: string) => Staff | undefined;
  supplierById: (id: string) => Supplier | undefined;
  slotById: (id: string) => Slot | undefined;
  /* cart */
  cart: CartLine[];
  cartItems: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartSavings: number;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  addToCart: (pid: string, vid: string, qty?: number, open?: boolean) => void;
  setQty: (key: string, qty: number) => void;
  qtyInCart: (pid: string, vid: string) => number;
  clearCart: () => void;
  couponCode?: string;
  coupon: CouponCheck | null;
  applyCoupon: (code: string) => CouponCheck;
  removeCoupon: () => void;
  quote: (zoneId: string | undefined, express: boolean) => Totals;
  placeOrder: (input: CheckoutInput) => Order;
  reorder: (orderId: string) => number;
  /* account */
  myOrders: Order[];
  toggleWish: (pid: string) => void;
  wished: (pid: string) => boolean;
  saveAddress: (a: SavedAddress) => void;
  setMyZone: (zone: string) => void;
  /* admin: orders */
  orderById: (id: string) => Order | undefined;
  setOrderStatus: (id: string, status: OrderStatus, courier?: string) => void;
  assignCourier: (id: string, courier: string) => void;
  setPayStatus: (id: string, status: PayStatus) => void;
  newOrderIds: string[];
  markOrdersSeen: (ids?: string[]) => void;
  /* admin: catalogue & stock */
  lowStock: { p: Product; v: Variant }[];
  newAlerts: string[];
  markAlertsSeen: () => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  addProduct: (p: Product) => void;
  updateVariant: (pid: string, vid: string, patch: Partial<Variant>) => void;
  adjustStock: (pid: string, vid: string, delta: number, reason: StockMove['reason'], ref?: string) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  /* admin: promotions */
  upsertCoupon: (c: Coupon) => void;
  deleteCoupon: (code: string) => void;
  upsertFlash: (f: FlashSale) => void;
  deleteFlash: (id: string) => void;
  /* admin: delivery */
  updateZone: (id: string, patch: Partial<Zone>) => void;
  updateSlot: (id: string, patch: Partial<Slot>) => void;
  /* admin: suppliers */
  upsertSupplier: (x: Supplier) => void;
  createPO: (po: Omit<PurchaseOrder, 'id' | 'createdAt'>) => string;
  setPOStatus: (id: string, status: POStatus) => void;
  updatePO: (id: string, patch: Partial<PurchaseOrder>) => void;
  /* admin: staff */
  updateRole: (id: string, patch: Partial<Role>) => void;
  upsertStaff: (x: Staff) => void;
  setActingAs: (id: string) => void;
  actor: Staff | undefined;
  can: (m: Module) => Access;
  /* demo */
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

function load(): State {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.v === STATE_VERSION) {
        const r = rebase(s);
        if (r !== s) localStorage.setItem(STORE_KEY, JSON.stringify(r));
        return r;
      }
    }
  } catch {}
  const s = seedState();
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {}
  return s;
}
const loadCart = (): CartState => {
  try {
    const c = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
    if (c && Array.isArray(c.lines)) return c;
  } catch {}
  return { lines: [] };
};

/** Keep alerts honest: a SKU back above its minimum can alert again next time it dips. */
function tidyAlerts(d: State) {
  const low = new Set(d.products.flatMap((p) => p.variants.filter((v) => v.stock <= v.min).map((v) => v.sku)));
  d.seenAlerts = d.seenAlerts.filter((sku) => low.has(sku));
}
function move(d: State, m: Omit<StockMove, 'id' | 'at'>) {
  const p = d.products.find((x) => x.id === m.pid);
  const v = p?.variants.find((x) => x.id === m.vid);
  if (!v) return;
  v.stock = Math.max(0, v.stock + m.delta);
  d.moves.unshift({ ...m, id: uid('mv'), at: Date.now() });
  d.moves = d.moves.slice(0, 300);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [s, setS] = useState<State>(() => ({ v: 0 }) as unknown as State);
  const [cart, setCart] = useState<CartState>({ lines: [] });
  const [cartOpen, setCartOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const sRef = useRef(s);
  sRef.current = s;
  const cartRef = useRef(cart);
  cartRef.current = cart;

  useEffect(() => {
    const st = load();
    sRef.current = st;
    setS(st);
    setCart(loadCart());
    setNow(Date.now());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORE_KEY) {
        const next = e.newValue ? (JSON.parse(e.newValue) as State) : load();
        sRef.current = next;
        setS(next);
      }
      if (e.key === CART_KEY) setCart(e.newValue ? JSON.parse(e.newValue) : { lines: [] });
    };
    window.addEventListener('storage', onStorage);
    // Flash sales start and end on the clock: re-price every 15 s.
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => {
      window.removeEventListener('storage', onStorage);
      clearInterval(id);
    };
  }, []);

  /** apply a mutation synchronously (callers can read what it produced) and persist */
  const mut = useCallback((fn: (d: State) => void) => {
    const next = structuredClone(sRef.current);
    fn(next);
    sRef.current = next;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {}
    setS(next);
    setNow(Date.now());
  }, []);
  const saveCart = useCallback((fn: (c: CartState) => CartState) => {
    const next = fn(cartRef.current);
    cartRef.current = next;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {}
    setCart(next);
  }, []);

  const value = useMemo<Store>(() => {
    const products = (s.products ?? []).filter((p) => p.active);
    const productById = (id: string) => s.products?.find((p) => p.id === id);
    const variantOf = (p: Product, vid: string) => p.variants.find((v) => v.id === vid);
    const flash = s.flash ?? [];
    const price = (p: Product, v: Variant) => priceOf(p, v, flash, now);
    const liveFlash = flash.filter((f) => isLive(f, now));
    const me = s.customers?.find((c) => c.id === s.meId) ?? ({ id: 'c-me', name: { ar: '', en: '' }, phone: '', zone: 'new-cairo', joinedAt: now, pastOrders: 0, pastSpent: 0 } as Customer);

    const cartItems: CartItem[] = [];
    for (const line of cart.lines) {
      const p = productById(line.pid);
      const v = p && variantOf(p, line.vid);
      if (!p || !v || !p.active) continue;
      const pr = price(p, v);
      cartItems.push({ line, p, v, price: pr, total: pr.price * line.qty, max: v.stock });
    }
    const buyable = cartItems.filter((i) => i.max > 0);
    const cartSubtotal = buyable.reduce((a, i) => a + i.price.price * Math.min(i.line.qty, i.max), 0);
    const cartSavings = buyable.reduce((a, i) => a + ((i.price.was ?? i.price.price) - i.price.price) * Math.min(i.line.qty, i.max), 0);
    const cartCount = cart.lines.reduce((a, l) => a + l.qty, 0);
    const coupon = cart.coupon && ready ? checkCoupon(cart.coupon, s, cartSubtotal, s.meId, now) : null;
    const lowStock = products.flatMap((p) => p.variants.filter((v) => v.stock <= v.min).map((v) => ({ p, v })));
    const actor = s.staff?.find((x) => x.id === s.actingAs);
    const role = s.roles?.find((r) => r.id === actor?.role);

    return {
      ready,
      now,
      s,
      products,
      categories: s.categories ?? [],
      productById,
      variantOf,
      price,
      liveFlash,
      flashOf: (pid) => flashFor(flash, pid, now),
      me,
      customerById: (id) => s.customers?.find((c) => c.id === id),
      zoneById: (id) => s.zones?.find((z) => z.id === id),
      staffById: (id) => s.staff?.find((x) => x.id === id),
      supplierById: (id) => s.suppliers?.find((x) => x.id === id),
      slotById: (id) => s.slots?.find((x) => x.id === id),

      cart: cart.lines,
      cartItems,
      cartCount,
      cartSubtotal,
      cartSavings,
      cartOpen,
      setCartOpen,
      addToCart: (pid, vid, qty = 1, open = true) => {
        const key = `${pid}|${vid}`;
        const p = productById(pid);
        const max = p?.variants.find((v) => v.id === vid)?.stock ?? 0;
        if (max <= 0) return;
        saveCart((c) => {
          const ex = c.lines.find((l) => l.key === key);
          const lines = ex
            ? c.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(max, l.qty + qty) } : l))
            : [...c.lines, { key, pid, vid, qty: Math.min(max, qty) }];
          return { ...c, lines };
        });
        if (open) setCartOpen(true);
      },
      setQty: (key, qty) =>
        saveCart((c) => ({ ...c, lines: qty <= 0 ? c.lines.filter((l) => l.key !== key) : c.lines.map((l) => (l.key === key ? { ...l, qty } : l)) })),
      qtyInCart: (pid, vid) => cart.lines.find((l) => l.key === `${pid}|${vid}`)?.qty ?? 0,
      clearCart: () => saveCart(() => ({ lines: [] })),
      couponCode: cart.coupon,
      coupon,
      applyCoupon: (code) => {
        const res = checkCoupon(code, sRef.current, cartSubtotal, sRef.current.meId, Date.now());
        if (res.ok) saveCart((c) => ({ ...c, coupon: res.coupon.code }));
        return res;
      },
      removeCoupon: () => saveCart((c) => ({ ...c, coupon: undefined })),
      quote: (zoneId, express) => totals(cartSubtotal, cartSavings, coupon?.ok ? coupon.coupon : undefined, s.zones?.find((z) => z.id === zoneId), express),
      placeOrder: (input) => {
        const cur = sRef.current;
        const id = `FM-${cur.nextOrderNo}`;
        const at = Date.now();
        const items = buyable.map((i) => ({ pid: i.p.id, vid: i.v.id, qty: Math.min(i.line.qty, i.max), price: i.price.price, was: i.price.was }));
        const c = coupon?.ok ? coupon.coupon : undefined;
        const zone = cur.zones.find((z) => z.id === input.address.zone);
        const t = totals(cartSubtotal, cartSavings, c, zone, input.slot === 'express');
        const status: PayStatus = input.method === 'card' ? 'paid' : input.method === 'cod' ? 'cod' : 'awaiting';
        let order!: Order;
        mut((d) => {
          order = {
            id,
            createdAt: at,
            customerId: d.meId,
            name: input.name.trim(),
            phone: input.phone.replace(/\s+/g, ''),
            address: input.address,
            day: input.day,
            slot: input.slot,
            items,
            subtotal: t.subtotal,
            discount: t.discount,
            delivery: t.delivery + t.express,
            total: t.total,
            coupon: c?.code,
            pay: { method: input.method, status, last4: input.last4, ref: input.ref },
            status: 'new',
            timeline: [{ s: 'new', at }],
            note: input.note?.trim() || undefined,
            user: true,
          };
          d.orders.unshift(order);
          d.nextOrderNo += 1;
          items.forEach((it) => move(d, { pid: it.pid, vid: it.vid, delta: -it.qty, reason: 'order', ref: id }));
          tidyAlerts(d);
          if (c) {
            const cc = d.coupons.find((x) => x.code === c.code);
            if (cc) cc.used += 1;
          }
          if (input.slot !== 'express') d.slotLoad[`${input.day}|${input.slot}`] = (d.slotLoad[`${input.day}|${input.slot}`] ?? 0) + 1;
          const me = d.customers.find((x) => x.id === d.meId);
          if (me) {
            me.lastOrderAt = at;
            me.phone = order.phone || me.phone;
            if (order.name && order.name !== me.name.ar && order.name !== me.name.en) me.name = { ar: order.name, en: order.name };
          }
          if (input.saveAddress && !d.addresses.some((a) => a.street === input.address.street && a.building === input.address.building)) {
            d.addresses.push({ ...input.address, id: uid('addr'), label: { ar: 'عنوان جديد', en: 'New address' } });
          }
        });
        saveCart(() => ({ lines: [] }));
        setCartOpen(false);
        return order;
      },
      reorder: (orderId) => {
        const o = s.orders.find((x) => x.id === orderId);
        if (!o) return 0;
        let added = 0;
        saveCart((c) => {
          const lines = [...c.lines];
          for (const it of o.items) {
            const p = productById(it.pid);
            const v = p && variantOf(p, it.vid);
            if (!p || !v || !p.active || v.stock <= 0) continue;
            const key = `${it.pid}|${it.vid}`;
            const ex = lines.find((l) => l.key === key);
            if (ex) ex.qty = Math.min(v.stock, ex.qty + it.qty);
            else lines.push({ key, pid: it.pid, vid: it.vid, qty: Math.min(v.stock, it.qty) });
            added += 1;
          }
          return { ...c, lines };
        });
        if (added) setCartOpen(true);
        return added;
      },

      myOrders: (s.orders ?? []).filter((o) => o.customerId === s.meId).sort((a, b) => b.createdAt - a.createdAt),
      toggleWish: (pid) => mut((d) => void (d.wishlist = d.wishlist.includes(pid) ? d.wishlist.filter((x) => x !== pid) : [...d.wishlist, pid])),
      wished: (pid) => !!s.wishlist?.includes(pid),
      saveAddress: (a) =>
        mut((d) => {
          const i = d.addresses.findIndex((x) => x.id === a.id);
          if (i >= 0) d.addresses[i] = a;
          else d.addresses.push(a);
        }),

      setMyZone: (zone) => mut((d) => void (d.customers.find((c) => c.id === d.meId)!.zone = zone)),

      orderById: (id) => s.orders?.find((o) => o.id.toUpperCase() === id.trim().toUpperCase()),
      setOrderStatus: (id, status, courier) =>
        mut((d) => {
          const o = d.orders.find((x) => x.id === id);
          if (!o || o.status === status) return;
          const at = Date.now();
          if (status === 'cancelled') {
            o.items.forEach((it) => move(d, { pid: it.pid, vid: it.vid, delta: it.qty, reason: 'cancel', ref: o.id }));
            if (o.pay.status === 'paid' && o.pay.method !== 'cod') o.pay.status = 'refunded';
            if (o.slot !== 'express') d.slotLoad[`${o.day}|${o.slot}`] = Math.max(0, (d.slotLoad[`${o.day}|${o.slot}`] ?? 1) - 1);
            tidyAlerts(d);
          }
          if (status === 'out' && !o.courier) {
            const busy = (sid: string) => d.orders.filter((x) => x.status === 'out' && x.courier === sid).length;
            const free = d.staff.filter((x) => x.courier && x.active).sort((a, b) => busy(a.id) - busy(b.id))[0];
            o.courier = courier ?? free?.id;
          } else if (courier) o.courier = courier;
          if (status === 'delivered' && o.pay.status === 'cod') o.pay.status = 'paid';
          o.status = status;
          o.timeline = [...o.timeline.filter((t) => t.s !== status), { s: status, at }];
          d.seenOrders = Array.from(new Set([...d.seenOrders, id]));
        }),
      assignCourier: (id, courier) => mut((d) => void (d.orders.find((x) => x.id === id)!.courier = courier)),
      setPayStatus: (id, status) => mut((d) => void (d.orders.find((x) => x.id === id)!.pay.status = status)),
      newOrderIds: (s.orders ?? []).filter((o) => !s.seenOrders.includes(o.id)).map((o) => o.id),
      markOrdersSeen: (ids) => mut((d) => void (d.seenOrders = Array.from(new Set([...d.seenOrders, ...(ids ?? d.orders.map((o) => o.id))])))),

      lowStock,
      newAlerts: lowStock.map((x) => x.v.sku).filter((sku) => !s.seenAlerts?.includes(sku)),
      markAlertsSeen: () => mut((d) => void (d.seenAlerts = d.products.flatMap((p) => p.variants.filter((v) => v.stock <= v.min).map((v) => v.sku)))),
      updateProduct: (id, patch) =>
        mut((d) => {
          const i = d.products.findIndex((p) => p.id === id);
          if (i >= 0) d.products[i] = { ...d.products[i], ...patch };
          tidyAlerts(d);
        }),
      addProduct: (p) => mut((d) => void d.products.unshift(p)),
      updateVariant: (pid, vid, patch) =>
        mut((d) => {
          const v = d.products.find((p) => p.id === pid)?.variants.find((x) => x.id === vid);
          if (v) Object.assign(v, patch);
          tidyAlerts(d);
        }),
      adjustStock: (pid, vid, delta, reason, ref) =>
        mut((d) => {
          move(d, { pid, vid, delta, reason, ref });
          tidyAlerts(d);
        }),
      updateCategory: (id, patch) =>
        mut((d) => {
          const c = d.categories.find((x) => x.id === id);
          if (c) Object.assign(c, patch);
        }),

      upsertCoupon: (c) =>
        mut((d) => {
          const i = d.coupons.findIndex((x) => x.code === c.code);
          if (i >= 0) d.coupons[i] = c;
          else d.coupons.unshift(c);
        }),
      deleteCoupon: (code) => mut((d) => void (d.coupons = d.coupons.filter((x) => x.code !== code))),
      upsertFlash: (f) =>
        mut((d) => {
          const i = d.flash.findIndex((x) => x.id === f.id);
          if (i >= 0) d.flash[i] = f;
          else d.flash.unshift(f);
        }),
      deleteFlash: (id) => mut((d) => void (d.flash = d.flash.filter((x) => x.id !== id))),

      updateZone: (id, patch) => mut((d) => void Object.assign(d.zones.find((z) => z.id === id)!, patch)),
      updateSlot: (id, patch) => mut((d) => void Object.assign(d.slots.find((z) => z.id === id)!, patch)),

      upsertSupplier: (x) =>
        mut((d) => {
          const i = d.suppliers.findIndex((y) => y.id === x.id);
          if (i >= 0) d.suppliers[i] = x;
          else d.suppliers.push(x);
        }),
      createPO: (po) => {
        const id = `PO-${sRef.current.nextPoNo}`;
        mut((d) => {
          d.pos.unshift({ ...po, id, createdAt: Date.now() });
          d.nextPoNo += 1;
        });
        return id;
      },
      setPOStatus: (id, status) =>
        mut((d) => {
          const po = d.pos.find((x) => x.id === id);
          if (!po || po.status === status) return;
          if (status === 'received') {
            po.lines.forEach((l) => move(d, { pid: l.pid, vid: l.vid, delta: l.qty, reason: 'po', ref: po.id }));
            po.receivedAt = Date.now();
            tidyAlerts(d);
          }
          po.status = status;
        }),

      updatePO: (id, patch) => mut((d) => void Object.assign(d.pos.find((x) => x.id === id)!, patch)),

      updateRole: (id, patch) => mut((d) => void Object.assign(d.roles.find((r) => r.id === id)!, patch)),
      upsertStaff: (x) =>
        mut((d) => {
          const i = d.staff.findIndex((y) => y.id === x.id);
          if (i >= 0) d.staff[i] = x;
          else d.staff.push(x);
        }),
      setActingAs: (id) => mut((d) => void (d.actingAs = id)),
      actor,
      can: (m) => role?.perms[m] ?? 'edit',

      reset: () => {
        const fresh = seedState();
        sRef.current = fresh;
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify(fresh));
          localStorage.removeItem(CART_KEY);
        } catch {}
        setS(fresh);
        cartRef.current = { lines: [] };
        setCart({ lines: [] });
        setNow(Date.now());
      },
    };
  }, [s, cart, cartOpen, ready, now, mut, saveCart]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
}
