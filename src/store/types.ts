import type { L } from '@/config/brand';
import type { Category, CatId, Product, Tag, Variant } from '@/data/catalog';

export type { Category, CatId, Product, Tag, Variant };

export type OrderStatus = 'new' | 'preparing' | 'out' | 'delivered' | 'cancelled';
export const PIPELINE: Exclude<OrderStatus, 'cancelled'>[] = ['new', 'preparing', 'out', 'delivered'];

export type PayMethod = 'cod' | 'instapay' | 'card';
/** cod: collect at the door · awaiting: InstaPay transfer to verify · paid · refunded */
export type PayStatus = 'cod' | 'awaiting' | 'paid' | 'refunded';

export type Address = { zone: string; area: string; street: string; building: string; floor?: string; apt?: string; notes?: string; /** English rendering of a seeded address */ en?: string };
export type SavedAddress = Address & { id: string; label: L };

export type OrderItem = { pid: string; vid: string; qty: number; price: number; was?: number };
export type Order = {
  id: string;
  createdAt: number;
  customerId: string;
  name: string;
  phone: string;
  address: Address;
  /** delivery day (YYYY-MM-DD) and slot id; 'express' = within the zone's ETA */
  day: string;
  slot: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  coupon?: string;
  pay: { method: PayMethod; status: PayStatus; last4?: string; ref?: string };
  status: OrderStatus;
  timeline: { s: OrderStatus; at: number }[];
  courier?: string;
  note?: string;
  /** placed from this browser (not seed) */
  user?: boolean;
};

export type Customer = {
  id: string;
  name: L;
  phone: string;
  zone: string;
  joinedAt: number;
  /** order history before the live data (seeded) */
  pastOrders: number;
  pastSpent: number;
  lastOrderAt?: number;
  tags?: ('vip' | 'new' | 'b2b')[];
  note?: string;
};

export type CouponType = 'percent' | 'amount' | 'delivery';
export type Coupon = {
  code: string;
  type: CouponType;
  value: number;
  min: number;
  label: L;
  used: number;
  limit?: number;
  active: boolean;
  expiresAt?: number;
  firstOrderOnly?: boolean;
  createdAt: number;
};

export type FlashSale = {
  id: string;
  title: L;
  pids: string[];
  percent: number;
  startsAt: number;
  endsAt: number;
  active: boolean;
  createdAt: number;
};

export type Zone = { id: string; name: L; fee: number; min: number; eta: number; active: boolean; express: boolean };
export type Slot = { id: string; start: number; end: number; capacity: number; active: boolean };

export type Supplier = {
  id: string;
  name: L;
  contact: L;
  phone: string;
  cats: CatId[];
  leadDays: number;
  terms: L;
  rating: number;
  active: boolean;
};
export type POStatus = 'draft' | 'sent' | 'received' | 'cancelled';
export type PurchaseOrder = {
  id: string;
  supplier: string;
  lines: { pid: string; vid: string; qty: number; cost: number }[];
  status: POStatus;
  createdAt: number;
  expectedAt: number;
  receivedAt?: number;
  note?: string;
};

export type Module = 'overview' | 'orders' | 'products' | 'inventory' | 'customers' | 'promotions' | 'delivery' | 'suppliers' | 'reports' | 'staff';
export const MODULES: Module[] = ['overview', 'orders', 'products', 'inventory', 'customers', 'promotions', 'delivery', 'suppliers', 'reports', 'staff'];
export type Access = 'none' | 'view' | 'edit';
export type Role = { id: string; name: L; desc: L; perms: Record<Module, Access>; locked?: boolean };
export type Staff = { id: string; name: L; role: string; phone: string; active: boolean; lastSeen: number; courier?: { vehicle: L; plate: string } };

export type StockMove = { id: string; at: number; pid: string; vid: string; delta: number; reason: 'order' | 'cancel' | 'po' | 'adjust' | 'waste'; ref?: string };

export type State = {
  v: number;
  /** when the seed was generated; on a later day every stored time is shifted forward by the gap */
  seededAt: number;
  products: Product[];
  categories: Category[];
  orders: Order[];
  customers: Customer[];
  coupons: Coupon[];
  flash: FlashSale[];
  zones: Zone[];
  slots: Slot[];
  /** bookings per `${day}|${slotId}` */
  slotLoad: Record<string, number>;
  suppliers: Supplier[];
  pos: PurchaseOrder[];
  roles: Role[];
  staff: Staff[];
  moves: StockMove[];
  /** customer account (the "signed-in" shopper of the demo) */
  meId: string;
  wishlist: string[];
  addresses: SavedAddress[];
  /** admin */
  seenOrders: string[];
  seenAlerts: string[];
  actingAs: string;
  nextOrderNo: number;
  nextPoNo: number;
};

export type CartLine = { key: string; pid: string; vid: string; qty: number };
