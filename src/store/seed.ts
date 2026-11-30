import { CATEGORIES, SEED_PRODUCTS } from '@/data/catalog';
import { DAY, isoDay, rng, startOfDay } from '@/lib/utils';
import { cumShare, history } from '@/lib/history';
import type { Coupon, Customer, FlashSale, Order, OrderStatus, PayMethod, PurchaseOrder, Role, SavedAddress, Slot, Staff, State, Supplier, Zone, Module, Access } from './types';

export const STATE_VERSION = 5;

/* ==================== Seed ====================
   A believable Tuesday in a Cairo grocery: orders in every stage of the pipeline, a few
   SKUs running low, one live flash sale, suppliers with open purchase orders. Generated
   relative to "now" so the dashboard always looks like today. */

export const ZONES: Zone[] = [
  { id: 'new-cairo', name: { ar: 'التجمع الخامس', en: 'New Cairo' }, fee: 25, min: 200, eta: 40, active: true, express: true },
  { id: 'maadi', name: { ar: 'المعادي', en: 'Maadi' }, fee: 30, min: 200, eta: 45, active: true, express: true },
  { id: 'zayed', name: { ar: 'الشيخ زايد', en: 'Sheikh Zayed' }, fee: 30, min: 250, eta: 50, active: true, express: true },
  { id: 'october', name: { ar: '٦ أكتوبر', en: '6th of October' }, fee: 35, min: 250, eta: 60, active: true, express: false },
  { id: 'heliopolis', name: { ar: 'مصر الجديدة', en: 'Heliopolis' }, fee: 30, min: 200, eta: 45, active: true, express: true },
  { id: 'nasr-city', name: { ar: 'مدينة نصر', en: 'Nasr City' }, fee: 25, min: 200, eta: 40, active: true, express: true },
  { id: 'zamalek', name: { ar: 'الزمالك', en: 'Zamalek' }, fee: 35, min: 250, eta: 50, active: true, express: true },
  { id: 'mohandessin', name: { ar: 'المهندسين والدقي', en: 'Mohandessin & Dokki' }, fee: 35, min: 250, eta: 50, active: true, express: false },
  { id: 'shorouk', name: { ar: 'الشروق', en: 'El Shorouk' }, fee: 40, min: 300, eta: 60, active: false, express: false },
];

const AREAS: Record<string, string[][]> = {
  'new-cairo': [['البنفسج ١٠', 'Banafseg 10'], ['النرجس عمارات', 'El Narges Buildings'], ['الياسمين ٤', 'El Yasmeen 4'], ['اللوتس الجنوبية', 'South Lotus']],
  maadi: [['دجلة', 'Degla'], ['سرايات المعادي', 'Sarayat El Maadi'], ['زهراء المعادي', 'Zahraa El Maadi']],
  zayed: [['الحي التاسع', 'District 9'], ['الحي السادس عشر', 'District 16']],
  october: [['الحي المتميز', 'El Motamayez District'], ['الحي الحادي عشر', 'District 11']],
  heliopolis: [['الكوربة', 'Korba'], ['الميرغني', 'El Merghany'], ['ميدان المحكمة', 'El Mahkama Square']],
  'nasr-city': [['الحي السابع', 'District 7'], ['مكرم عبيد', 'Makram Ebeid'], ['عباس العقاد', 'Abbas El Akkad']],
  zamalek: [['أبو الفدا', 'Abou El Feda'], ['حسن صبري', 'Hassan Sabry']],
  mohandessin: [['شهاب', 'Shehab'], ['الدقي', 'Dokki'], ['جامعة الدول', 'Gameat El Dewal']],
};
export const areaOf = (zone: string, i: number) => {
  const list = AREAS[zone] ?? [['—', '—']];
  return list[i % list.length];
};

export const SLOTS: Slot[] = [
  { id: 's09', start: 9 * 60, end: 11 * 60, capacity: 18, active: true },
  { id: 's11', start: 11 * 60, end: 13 * 60, capacity: 18, active: true },
  { id: 's13', start: 13 * 60, end: 15 * 60, capacity: 18, active: true },
  { id: 's15', start: 15 * 60, end: 17 * 60, capacity: 18, active: true },
  { id: 's17', start: 17 * 60, end: 19 * 60, capacity: 22, active: true },
  { id: 's19', start: 19 * 60, end: 21 * 60, capacity: 22, active: true },
  { id: 's21', start: 21 * 60, end: 23 * 60, capacity: 14, active: true },
];

export const SUPPLIERS: Supplier[] = [
  { id: 'sup-nubaria', name: { ar: 'تعاونية مزارعي النوبارية', en: 'Nubaria Growers Co-op' }, contact: { ar: 'م. عادل رزق', en: 'Eng. Adel Rizk' }, phone: '01000000101', cats: ['fruits'], leadDays: 1, terms: { ar: 'دفع خلال ٧ أيام', en: 'Net 7' }, rating: 4.7, active: true },
  { id: 'sup-fayoum', name: { ar: 'مزارع الفيوم العائلية', en: 'Fayoum Family Farms' }, contact: { ar: 'الحاج سيد عويس', en: 'Hajj Sayed Ewais' }, phone: '01000000102', cats: ['vegetables'], leadDays: 1, terms: { ar: 'كاش عند الاستلام', en: 'Cash on receipt' }, rating: 4.5, active: true },
  { id: 'sup-dairy', name: { ar: 'ألبان الدلتا', en: 'Delta Dairy' }, contact: { ar: 'أ. منال شاكر', en: 'Ms. Manal Shaker' }, phone: '01000000103', cats: ['dairy'], leadDays: 1, terms: { ar: 'دفع خلال ١٤ يوم', en: 'Net 14' }, rating: 4.6, active: true },
  { id: 'sup-meat', name: { ar: 'مواشي الشرقية', en: 'Sharqia Livestock' }, contact: { ar: 'أ. رمضان عبد الحميد', en: 'Mr. Ramadan Abdelhamid' }, phone: '01000000104', cats: ['meat'], leadDays: 2, terms: { ar: 'دفع خلال ٧ أيام', en: 'Net 7' }, rating: 4.4, active: true },
  { id: 'sup-siwa', name: { ar: 'منتجين واحة سيوة', en: 'Siwa Oasis Producers' }, contact: { ar: 'أ. عمر الكيلاني', en: 'Mr. Omar El Kilany' }, phone: '01000000105', cats: ['dates', 'pantry'], leadDays: 4, terms: { ar: 'دفع خلال ٣٠ يوم', en: 'Net 30' }, rating: 4.9, active: true },
  { id: 'sup-pantry', name: { ar: 'جملة القاهرة للبقالة', en: 'Cairo Pantry Wholesale' }, contact: { ar: 'أ. وائل حنفي', en: 'Mr. Wael Hanafy' }, phone: '01000000106', cats: ['pantry', 'dates'], leadDays: 2, terms: { ar: 'دفع خلال ٣٠ يوم', en: 'Net 30' }, rating: 4.3, active: true },
  { id: 'sup-bakery', name: { ar: 'المخبز والعصارة (داخلي)', en: 'In-house bakery & juice bar' }, contact: { ar: 'شيف نبيل', en: 'Chef Nabil' }, phone: '01000000107', cats: ['bakery', 'drinks'], leadDays: 0, terms: { ar: 'إنتاج داخلي', en: 'In-house' }, rating: 4.8, active: true },
];

const all = (a: Access): Record<Module, Access> => ({ overview: a, orders: a, products: a, inventory: a, customers: a, promotions: a, delivery: a, suppliers: a, reports: a, staff: a });
export const ROLES: Role[] = [
  { id: 'owner', name: { ar: 'المالك', en: 'Owner' }, desc: { ar: 'صلاحيات كاملة على كل حاجة', en: 'Full access to everything' }, perms: all('edit'), locked: true },
  { id: 'manager', name: { ar: 'مدير الفرع', en: 'Store manager' }, desc: { ar: 'تشغيل يومي كامل من غير الصلاحيات', en: 'Runs the day; cannot change roles' }, perms: { ...all('edit'), staff: 'view' } },
  { id: 'picker', name: { ar: 'مجهّز طلبات', en: 'Picker' }, desc: { ar: 'يجهّز الطلبات ويعدّل المخزون', en: 'Picks orders and adjusts stock' }, perms: { ...all('none'), overview: 'view', orders: 'edit', inventory: 'edit', products: 'view' } },
  { id: 'dispatcher', name: { ar: 'مسؤول التوصيل', en: 'Dispatcher' }, desc: { ar: 'يوزّع الطلبات على المناديب ويدير المناطق', en: 'Assigns couriers and runs zones and slots' }, perms: { ...all('none'), overview: 'view', orders: 'edit', delivery: 'edit', customers: 'view' } },
  { id: 'support', name: { ar: 'خدمة العملاء', en: 'Customer care' }, desc: { ar: 'يتابع الطلبات ويرد على العملاء', en: 'Follows orders and looks after customers' }, perms: { ...all('none'), overview: 'view', orders: 'view', customers: 'edit', promotions: 'view' } },
  { id: 'courier', name: { ar: 'مندوب توصيل', en: 'Courier' }, desc: { ar: 'بيشوف طلباته بس من الموبايل', en: 'Sees only their own deliveries' }, perms: { ...all('none'), orders: 'view' } },
];

export function seedStaff(now: number): Staff[] {
  const ago = (m: number) => now - m * 60000;
  return [
    { id: 'st-owner', name: { ar: 'هاني المصري', en: 'Hany El Masry' }, role: 'owner', phone: '01000000201', active: true, lastSeen: ago(1) },
    { id: 'st-rania', name: { ar: 'رانيا حسين', en: 'Rania Hussein' }, role: 'manager', phone: '01000000202', active: true, lastSeen: ago(6) },
    { id: 'st-mohamed', name: { ar: 'محمد سعيد', en: 'Mohamed Saeed' }, role: 'picker', phone: '01000000203', active: true, lastSeen: ago(2) },
    { id: 'st-aya', name: { ar: 'آية عبد العزيز', en: 'Aya Abdelaziz' }, role: 'picker', phone: '01000000204', active: true, lastSeen: ago(11) },
    { id: 'st-sameh', name: { ar: 'سامح يوسف', en: 'Sameh Youssef' }, role: 'dispatcher', phone: '01000000205', active: true, lastSeen: ago(4) },
    { id: 'st-noha', name: { ar: 'نهى كامل', en: 'Noha Kamel' }, role: 'support', phone: '01000000206', active: true, lastSeen: ago(25) },
    { id: 'st-mina', name: { ar: 'مينا جرجس', en: 'Mina Girgis' }, role: 'courier', phone: '01000000207', active: true, lastSeen: ago(3), courier: { vehicle: { ar: 'موتوسيكل', en: 'Motorbike' }, plate: 'ق ص ن 482' } },
    { id: 'st-abdo', name: { ar: 'عبده رمضان', en: 'Abdo Ramadan' }, role: 'courier', phone: '01000000208', active: true, lastSeen: ago(8), courier: { vehicle: { ar: 'موتوسيكل', en: 'Motorbike' }, plate: 'م ع ر 913' } },
    { id: 'st-hossam', name: { ar: 'حسام شوقي', en: 'Hossam Shawky' }, role: 'courier', phone: '01000000209', active: true, lastSeen: ago(14), courier: { vehicle: { ar: 'عربية فان', en: 'Van' }, plate: 'ط ب ج 275' } },
    { id: 'st-nagy', name: { ar: 'أحمد ناجي', en: 'Ahmed Nagy' }, role: 'courier', phone: '01000000210', active: false, lastSeen: ago(60 * 26), courier: { vehicle: { ar: 'موتوسيكل', en: 'Motorbike' }, plate: 'س و ل 604' } },
  ];
}

const NAMES: [string, string][] = [
  ['سلمى عادل', 'Salma Adel'], ['أحمد حسن', 'Ahmed Hassan'], ['منى فاروق', 'Mona Farouk'], ['كريم سامي', 'Karim Samy'], ['نورهان علي', 'Nourhan Ali'],
  ['عمر نبيل', 'Omar Nabil'], ['ياسمين رأفت', 'Yasmine Raafat'], ['محمود عبد الله', 'Mahmoud Abdallah'], ['هبة مصطفى', 'Heba Mostafa'], ['شريف منصور', 'Sherif Mansour'],
  ['دينا الجمال', 'Dina El Gammal'], ['طارق فهمي', 'Tarek Fahmy'], ['رنا إبراهيم', 'Rana Ibrahim'], ['مصطفى كمال', 'Mostafa Kamal'], ['لبنى سعيد', 'Lobna Saeed'],
  ['يوسف عزت', 'Youssef Ezzat'], ['فريدة حمدي', 'Farida Hamdy'], ['حازم رشاد', 'Hazem Rashad'], ['مريم نصر', 'Mariam Nasr'], ['إسلام فتحي', 'Islam Fathy'],
  ['سارة وجدي', 'Sara Wagdy'], ['هشام زكي', 'Hisham Zaki'], ['نادين شكري', 'Nadine Shoukry'], ['علي مراد', 'Ali Morad'], ['جميلة توفيق', 'Gamila Tawfik'],
  ['باسم سليمان', 'Bassem Soliman'], ['أميرة لطفي', 'Amira Lotfy'], ['خالد عبد الرحمن', 'Khaled Abdelrahman'], ['ريهام صبري', 'Reham Sabry'], ['وليد عثمان', 'Walid Osman'],
  ['إنجي حلمي', 'Engy Helmy'], ['أيمن جاد', 'Ayman Gad'], ['ملك الشناوي', 'Malak El Shennawy'], ['عصام بدر', 'Essam Badr'], ['هالة يسري', 'Hala Yousry'],
  ['تامر عوض', 'Tamer Awad'], ['كافيه الركن', 'The Corner Café'], ['مطبخ سُفرة', 'Sofra Kitchen'],
];
const ZONE_ROT = ['new-cairo', 'maadi', 'zayed', 'heliopolis', 'nasr-city', 'new-cairo', 'october', 'zamalek', 'mohandessin', 'maadi', 'new-cairo', 'heliopolis'];

function seedCustomers(now: number): Customer[] {
  const r = rng('customers');
  return NAMES.map(([ar, en], i) => {
    const b2b = i >= NAMES.length - 2;
    const pastOrders = i === 0 ? 5 : b2b ? 40 + Math.floor(r() * 30) : Math.floor(r() * 26) + (i % 7 === 0 ? 0 : 2);
    const basket = b2b ? 1900 : 380 + Math.floor(r() * 320);
    const spent = pastOrders * basket;
    const joinedDaysAgo = i % 7 === 0 && i !== 0 ? Math.floor(r() * 6) : 30 + Math.floor(r() * 520);
    const lastDays = pastOrders === 0 ? undefined : i % 9 === 4 ? 38 + Math.floor(r() * 30) : Math.floor(r() * 14) + 1;
    const tags: Customer['tags'] = [];
    if (b2b) tags.push('b2b');
    else if (spent > 9000) tags.push('vip');
    if (joinedDaysAgo < 8) tags.push('new');
    return {
      id: i === 0 ? 'c-me' : `c-${String(i + 100)}`,
      name: { ar, en },
      phone: `010${String(20000000 + ((i * 7919 + 1301) % 79999999)).padStart(8, '0')}`,
      zone: i === 0 ? 'new-cairo' : ZONE_ROT[i % ZONE_ROT.length],
      joinedAt: now - joinedDaysAgo * DAY,
      pastOrders,
      pastSpent: spent,
      lastOrderAt: lastDays != null ? now - lastDays * DAY : undefined,
      tags,
    };
  });
}

function seedCoupons(now: number): Coupon[] {
  return [
    { code: 'FRESH15', type: 'percent', value: 15, min: 400, label: { ar: '١٥٪ خصم على الطلب من ٤٠٠ ج.م', en: '15% off orders over EGP 400' }, used: 182, limit: 500, active: true, expiresAt: now + 12 * DAY, createdAt: now - 18 * DAY },
    { code: 'SAVE50', type: 'amount', value: 50, min: 600, label: { ar: '٥٠ ج.م خصم على الطلب من ٦٠٠ ج.م', en: 'EGP 50 off orders over EGP 600' }, used: 96, active: true, createdAt: now - 30 * DAY },
    { code: 'FREEDEL', type: 'delivery', value: 0, min: 300, label: { ar: 'توصيل مجاني من ٣٠٠ ج.م', en: 'Free delivery over EGP 300' }, used: 341, active: true, createdAt: now - 45 * DAY },
    { code: 'WELCOME20', type: 'percent', value: 20, min: 250, label: { ar: '٢٠٪ على أول طلب', en: '20% off your first order' }, used: 128, active: true, firstOrderOnly: true, createdAt: now - 60 * DAY },
    { code: 'SIWA10', type: 'percent', value: 10, min: 200, label: { ar: '١٠٪ على منتجات سيوة', en: '10% off Siwa products' }, used: 75, limit: 75, active: false, expiresAt: now - 3 * DAY, createdAt: now - 33 * DAY },
  ];
}

function seedFlash(now: number): FlashSale[] {
  const sod = startOfDay(now);
  return [
    { id: 'fs-season', title: { ar: 'فاكهة الموسم', en: 'Fruit of the season' }, pids: ['pomegranate', 'persimmon', 'guava'], percent: 20, startsAt: now - 3 * 3600000, endsAt: now + 7 * 3600000 + 25 * 60000, active: true, createdAt: now - 2 * DAY },
    { id: 'fs-breakfast', title: { ar: 'فطار الجمعة', en: 'Friday breakfast' }, pids: ['feteer', 'eggs', 'domiati', 'baladi-bread'], percent: 15, startsAt: sod + 2 * DAY + 8 * 3600000, endsAt: sod + 2 * DAY + 13 * 3600000, active: true, createdAt: now - DAY },
    { id: 'fs-dates', title: { ar: 'أسبوع تمور سيوة', en: 'Siwa dates week' }, pids: ['siwa-dates', 'medjool', 'dried-figs'], percent: 12, startsAt: sod - 9 * DAY, endsAt: sod - 2 * DAY, active: true, createdAt: now - 10 * DAY },
  ];
}

const STATUS_FLOW: OrderStatus[] = ['new', 'preparing', 'out', 'delivered'];

function makeOrder(
  r: () => number,
  no: number,
  c: Customer,
  createdAt: number,
  status: OrderStatus,
  now: number,
  slotLoad: Record<string, number>,
  courierIds: string[],
): Order {
  const products = SEED_PRODUCTS;
  const lines = 4 + Math.floor(r() * 4);
  const picked = new Set<number>();
  const items = [] as Order['items'];
  while (items.length < lines) {
    const i = Math.floor(r() * products.length);
    if (picked.has(i)) continue;
    picked.add(i);
    const p = products[i];
    const v = p.variants[Math.floor(r() * p.variants.length)];
    items.push({ pid: p.id, vid: v.id, qty: 1 + (r() < 0.3 ? 1 : 0) + (r() < 0.1 ? 1 : 0), price: v.price, was: v.was });
  }
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const zone = ZONES.find((z) => z.id === c.zone) ?? ZONES[0];
  const useCoupon = r() < 0.22 && subtotal >= 400;
  const discount = useCoupon ? Math.round(subtotal * 0.15) : 0;
  const delivery = subtotal >= 600 ? 0 : zone.fee;
  const y = r();
  const method: PayMethod = y < 0.56 ? 'cod' : y < 0.8 ? 'card' : 'instapay';
  // timeline
  const gaps = [0, 8 + r() * 8, 28 + r() * 14, 60 + r() * 25].map((m) => m * 60000);
  const steps = status === 'cancelled' ? ['new'] : STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(status) + 1);
  const timeline = steps.map((s, i) => ({ s: s as OrderStatus, at: Math.min(createdAt + gaps[i], now - (steps.length - i) * 60000) }));
  if (status === 'cancelled') timeline.push({ s: 'cancelled', at: createdAt + 12 * 60000 });
  const express = r() < 0.45 && zone.express;
  const created = new Date(createdAt);
  const createdMin = created.getHours() * 60 + created.getMinutes();
  const slot = express ? 'express' : (SLOTS.find((s) => s.start >= createdMin + 60) ?? SLOTS[SLOTS.length - 1]).id;
  const day = isoDay(createdAt);
  if (slot !== 'express') slotLoad[`${day}|${slot}`] = (slotLoad[`${day}|${slot}`] ?? 0) + 1;
  const [areaAr, areaEn] = areaOf(zone.id, no);
  const street = 10 + (no % 80);
  const building = 3 + (no % 40);
  const delivered = status === 'delivered';
  return {
    id: `FM-${no}`,
    createdAt,
    customerId: c.id,
    name: c.name.ar,
    phone: c.phone,
    address: { zone: zone.id, area: areaAr, street: `شارع ${street}`, building: String(building), floor: String(1 + (no % 9)), apt: String(2 + (no % 14)), en: `${building} Street ${street}, ${areaEn}` },
    day,
    slot,
    items,
    subtotal,
    discount,
    delivery,
    total: subtotal - discount + delivery,
    coupon: useCoupon ? 'FRESH15' : undefined,
    pay: {
      method,
      status: method === 'cod' ? (delivered ? 'paid' : 'cod') : method === 'card' ? 'paid' : status === 'new' && r() < 0.6 ? 'awaiting' : 'paid',
      last4: method === 'card' ? String(1000 + Math.floor(r() * 8999)) : undefined,
      ref: method === 'instapay' ? `IP${Math.floor(10000000 + r() * 89999999)}` : undefined,
    },
    status,
    timeline,
    courier: status === 'out' || delivered ? courierIds[no % courierIds.length] : undefined,
  };
}

export function seedState(now = Date.now()): State {
  const customers = seedCustomers(now);
  const staff = seedStaff(now);
  const couriers = staff.filter((s) => s.courier && s.active).map((s) => s.id);
  const slotLoad: Record<string, number> = {};
  const r = rng(`orders-${isoDay(now)}`);
  const orders: Order[] = [];
  let no = 10452;
  const others = customers.filter((c) => c.id !== 'c-me');

  // Yesterday: all delivered (one cancelled)
  for (let i = 0; i < 9; i++) {
    const t = startOfDay(now) - DAY + (9 + i * 1.3) * 3600000;
    orders.push(makeOrder(r, no++, others[(i * 5) % others.length], t, i === 4 ? 'cancelled' : 'delivered', now, slotLoad, couriers));
  }
  // Today: as many orders as a typical day has by this hour, placed along the hourly curve
  const sod = startOfDay(now);
  const minute = Math.round((now - sod) / 60000);
  const yesterday = history(1, now)[0];
  const todayCount = Math.max(12, Math.round(yesterday.orders * cumShare(minute) * 1.08));
  const stamps: number[] = [];
  for (let i = 0; i < todayCount; i++) {
    // inverse-CDF sampling over the hours that have passed
    const target = ((i + 0.5) / todayCount) * cumShare(minute);
    let lo = 0;
    let hi = Math.max(minute, 1);
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) / 2;
      if (cumShare(mid) < target) lo = mid;
      else hi = mid;
    }
    stamps.push(Math.min(now - (todayCount - i) * 60000, sod + lo * 60000));
  }
  if (cumShare(minute) < 0.05) stamps.forEach((_, i) => (stamps[i] = now - (todayCount - i) * 7 * 60000));
  stamps.forEach((t, i) => {
    const fromEnd = todayCount - 1 - i;
    const status: OrderStatus = fromEnd < 3 ? 'new' : fromEnd < 6 ? 'preparing' : fromEnd < 9 ? 'out' : fromEnd === 13 || fromEnd === 29 ? 'cancelled' : 'delivered';
    orders.push(makeOrder(r, no++, others[(i * 7 + 3) % others.length], t, status, now, slotLoad, couriers));
  });

  // The demo shopper's own history
  const me = customers[0];
  const mine = [40, 26, 17, 9, 3].map((d, i) => makeOrder(r, 10300 + i * 31, me, now - d * DAY - (2 + i) * 3600000, 'delivered', now, slotLoad, couriers));
  orders.push(...mine);
  me.lastOrderAt = mine[mine.length - 1].createdAt;

  // Slots already filling up today and tomorrow
  const fill = rng(`slots-${isoDay(now)}`);
  [0, 1].forEach((d) => {
    const day = isoDay(now + d * DAY);
    SLOTS.forEach((s, i) => {
      const k = `${day}|${s.id}`;
      const base = d === 0 ? 6 + Math.floor(fill() * 9) : 2 + Math.floor(fill() * 8);
      slotLoad[k] = Math.min(s.capacity, (slotLoad[k] ?? 0) + base + (d === 0 && i === 4 ? s.capacity : 0));
    });
  });

  orders.sort((a, b) => b.createdAt - a.createdAt);

  // Stock reflects today's sales already, so start from catalogue levels.
  const products = structuredClone(SEED_PRODUCTS);

  const pos: PurchaseOrder[] = [
    { id: 'PO-2041', supplier: 'sup-fayoum', lines: [{ pid: 'tomato', vid: '1kg', qty: 120, cost: 17 }, { pid: 'cucumber', vid: '1kg', qty: 80, cost: 18 }, { pid: 'molokhia', vid: '500g', qty: 40, cost: 13 }], status: 'received', createdAt: now - 3 * DAY, expectedAt: now - 2 * DAY, receivedAt: now - 2 * DAY + 3600000 },
    { id: 'PO-2042', supplier: 'sup-siwa', lines: [{ pid: 'medjool', vid: '500g', qty: 30, cost: 150 }, { pid: 'siwa-dates', vid: '1kg', qty: 20, cost: 125 }, { pid: 'olive-oil', vid: '1l', qty: 12, cost: 340 }], status: 'sent', createdAt: now - DAY, expectedAt: now + DAY },
    { id: 'PO-2043', supplier: 'sup-dairy', lines: [{ pid: 'milk', vid: '1l', qty: 60, cost: 34 }, { pid: 'eggs', vid: '30pc', qty: 20, cost: 142 }], status: 'draft', createdAt: now - 2 * 3600000, expectedAt: now + DAY },
  ];

  const addresses: SavedAddress[] = [
    { id: 'addr-home', label: { ar: 'البيت', en: 'Home' }, zone: 'new-cairo', area: 'البنفسج ١٠', street: 'شارع ٩٠ الجنوبي', building: '27', floor: '3', apt: '12', en: '27 South 90th Street, Banafseg 10' },
    { id: 'addr-work', label: { ar: 'الشغل', en: 'Work' }, zone: 'maadi', area: 'دجلة', street: 'شارع ٢٥٠', building: '8', floor: '5', apt: '—', en: '8 Street 250, Degla' },
  ];

  return {
    v: STATE_VERSION,
    seededAt: now,
    products,
    categories: structuredClone(CATEGORIES),
    orders,
    customers,
    coupons: seedCoupons(now),
    flash: seedFlash(now),
    zones: structuredClone(ZONES),
    slots: structuredClone(SLOTS),
    slotLoad,
    suppliers: structuredClone(SUPPLIERS),
    pos,
    roles: structuredClone(ROLES),
    staff,
    moves: [],
    meId: 'c-me',
    wishlist: ['siwa-dates', 'olive-oil', 'feteer', 'strawberry'],
    addresses,
    seenOrders: orders.map((o) => o.id),
    seenAlerts: products.flatMap((p) => p.variants.filter((v) => v.stock <= v.min).map((v) => v.sku)),
    actingAs: 'st-owner',
    nextOrderNo: no,
    nextPoNo: 2044,
  };
}

/* On a later day, shift every stored time forward so the seeded day still reads as "today". */
export function rebase(s: State, now = Date.now()): State {
  if (startOfDay(now) === startOfDay(s.seededAt)) return s;
  const d = now - s.seededAt;
  const days = Math.round((startOfDay(now) - startOfDay(s.seededAt)) / DAY);
  const sh = (t?: number) => (t == null ? t : t + d);
  const shDay = (iso: string) => isoDay(new Date(`${iso}T12:00:00`).getTime() + days * DAY);
  const out = structuredClone(s);
  out.seededAt = now;
  out.orders.forEach((o) => {
    o.createdAt += d;
    o.timeline.forEach((t) => (t.at += d));
    o.day = shDay(o.day);
  });
  out.customers.forEach((c) => {
    c.joinedAt += d;
    c.lastOrderAt = sh(c.lastOrderAt);
  });
  out.coupons.forEach((c) => {
    c.createdAt += d;
    c.expiresAt = sh(c.expiresAt);
  });
  out.flash.forEach((f) => {
    f.startsAt += d;
    f.endsAt += d;
    f.createdAt += d;
  });
  out.pos.forEach((p) => {
    p.createdAt += d;
    p.expectedAt += d;
    p.receivedAt = sh(p.receivedAt);
  });
  out.staff.forEach((x) => (x.lastSeen += d));
  out.moves.forEach((m) => (m.at += d));
  out.slotLoad = Object.fromEntries(Object.entries(s.slotLoad).map(([k, n]) => {
    const [day, id] = k.split('|');
    return [`${shDay(day)}|${id}`, n];
  }));
  return out;
}
