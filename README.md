# FreshMart · فريش مارت — Egyptian online supermarket demo

A front-end-only demo of a premium Egyptian online grocery: storefront + admin, Arabic-first (RTL)
with an English toggle. No backend — one shared store in `localStorage`, synced live between open
tabs, so anything the customer does shows up in the admin immediately and the other way round.

```bash
npm install
npm run dev        # http://localhost:3200
npm run build      # production build (69 pages)
```

## Routes

| Store | | Admin (`/admin`) | |
| --- | --- | --- | --- |
| `/` | Home: hero, live flash sales, aisles, farm story | `/admin` | Overview: KPIs vs same time yesterday, 14-day sales, live pipeline, slot capacity |
| `/shop` | Filters (aisle, offers, stock, price, type), search, sort | `/admin/orders` | Board New → Preparing → Out for delivery → Delivered, list view, order panel |
| `/product/[id]` | Size variants, discount, availability, next slot | `/admin/products` | Products, variants, SKUs, prices, compare-at, cost; categories |
| `/checkout` | Address, delivery slot / express, mock payment (cash, InstaPay, card) | `/admin/inventory` | Per-SKU stock, low-stock alerts, count / receive / waste, one-click reorder |
| `/account` | Orders + reorder, wishlist, addresses | `/admin/customers` | Segments (VIP, new, lapsing, business), spend, history |
| `/track/[id]` | Live order tracking (steps, map, courier) | `/admin/promotions` | Flash sales and coupons — live on the store at once |
| | | `/admin/delivery` | Zones (fee, minimum, express) and time slots (capacity) |
| | | `/admin/suppliers` | Suppliers and purchase orders (receiving adds stock) |
| | | `/admin/reports` | 7 / 30 / 90 days, by aisle / zone / payment / hour, top products, CSV |
| | | `/admin/staff` | Team, roles, permission matrix, “Act as” to preview a role |

## Demo script (two tabs: store + `/admin`)

1. Store: add 2 × strawberries 500 g plus a few items, apply **FRESH15** in the basket, pay cash on delivery.
2. Admin: a “new order” toast and the bell appear, the order lands in **New**, stock drops — strawberries 500 g
   falls below its minimum and raises a red **low stock** alert.
3. Admin: *Start preparing* → *Hand to courier*. The customer’s tracking page updates by itself and the courier
   moves on the map.
4. Admin → Promotions → *Flash sale*: pick products and a discount; the store home shows the sale immediately.
5. Admin sidebar → **Reset demo** puts everything back.

Coupons in the seed: `FRESH15`, `SAVE50`, `FREEDEL`, `WELCOME20` (first order only), `SIWA10` (expired).
Card payments are mock only: any 16 digits pass, nothing is charged, only the last 4 digits are kept.

## Re-branding for a client

- `src/config/brand.ts` — name, phone (demo number), InstaPay handle, free-delivery threshold.
- `src/data/catalog.ts` — aisles and products (Arabic + English, sizes, prices, stock, minimums).
- `src/store/seed.ts` — zones, slots, suppliers, staff, roles, customers, coupons, flash sales.
- Colours and type live in `src/app/globals.css` and `tailwind.config.ts` (amber is reserved for promotions).

## Notes

- Seeded data is generated relative to “now”; on a later day every stored time is shifted forward so the
  dashboard always reads as today. History for reports is deterministic per date.
- Arabic: numbers and times use Western digits; time ranges use bidi isolates so “7–9 م” reads correctly.
- Photos: Unsplash License, saved locally; see `public/images/CREDITS.md`.
