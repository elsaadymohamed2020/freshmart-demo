'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { CatId, Product, Tag } from '@/store/types';
import { Modal, Switch, Empty } from '@/components/ui/kit';
import ProductCard, { CardSkeleton } from './ProductCard';
import { matches } from './SearchBox';
import { cn } from '@/lib/utils';

type Sort = 'reco' | 'price-asc' | 'price-desc' | 'discount' | 'name';
const BANDS = [
  { id: 'u50', min: 0, max: 50 },
  { id: '50-150', min: 50, max: 150 },
  { id: '150-300', min: 150, max: 300 },
  { id: '300', min: 300, max: Infinity },
] as const;

function useFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const get = (k: string) => params.get(k) ?? '';
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  };
  return {
    cat: get('cat') as CatId | '',
    q: get('q'),
    sort: (get('sort') || 'reco') as Sort,
    offers: get('offers') === '1',
    stock: get('stock') === '1',
    tag: get('tag') as Tag | '',
    band: get('price'),
    set,
  };
}

function FilterPanel({ f, counts }: { f: ReturnType<typeof useFilters>; counts: Record<string, number> }) {
  const { tx, nm } = useLang();
  const store = useStore();
  const tags: { id: Tag; label: string }[] = [
    { id: 'seasonal', label: tx('موسمي', 'In season') },
    { id: 'local', label: tx('بلدي', 'Local') },
    { id: 'organic', label: tx('عضوي', 'Organic') },
    { id: 'new', label: tx('جديد', 'New') },
  ];
  const bandLabel = (b: (typeof BANDS)[number]) =>
    b.id === 'u50' ? tx('أقل من 50 ج.م', 'Under EGP 50') : b.id === '300' ? tx('أكتر من 300 ج.م', 'Over EGP 300') : tx(`${b.min}–${b.max} ج.م`, `EGP ${b.min}–${b.max}`);
  const h = 'mb-3 text-caption font-semibold text-subtle';
  return (
    <div className="space-y-8">
      <div>
        <h3 className={h}>{tx('الأقسام', 'Aisles')}</h3>
        <ul className="space-y-0.5">
          {[{ id: '' as const, name: { ar: 'كل المنتجات', en: 'All products' } }, ...store.categories].map((c) => (
            <li key={c.id || 'all'}>
              <button
                type="button"
                onClick={() => f.set({ cat: c.id || null })}
                className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-small transition-colors', f.cat === c.id ? 'bg-ink font-semibold text-surface' : 'text-muted hover:bg-raised hover:text-ink')}
              >
                {nm(c.name)}
                <span className={cn('num text-caption', f.cat === c.id ? 'opacity-70' : 'text-subtle')}>{counts[c.id || 'all'] ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-4">
        <label className="flex items-center justify-between gap-3 text-small font-medium text-ink">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-promo" /> {tx('العروض بس', 'Offers only')}
          </span>
          <Switch on={f.offers} onChange={(v) => f.set({ offers: v ? '1' : null })} label={tx('العروض بس', 'Offers only')} />
        </label>
        <label className="flex items-center justify-between gap-3 text-small font-medium text-ink">
          {tx('المتوفر بس', 'In stock only')}
          <Switch on={f.stock} onChange={(v) => f.set({ stock: v ? '1' : null })} label={tx('المتوفر بس', 'In stock only')} />
        </label>
      </div>
      <div>
        <h3 className={h}>{tx('السعر', 'Price')}</h3>
        <div className="space-y-1">
          {BANDS.map((b) => (
            <label key={b.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-small text-muted hover:text-ink">
              <input type="radio" name="price" checked={f.band === b.id} onChange={() => f.set({ price: b.id })} className="h-4 w-4 accent-[rgb(var(--brand))]" />
              <span className="num">{bandLabel(b)}</span>
            </label>
          ))}
          {f.band && (
            <button type="button" onClick={() => f.set({ price: null })} className="px-1 text-caption font-semibold text-brand hover:underline">
              {tx('أي سعر', 'Any price')}
            </button>
          )}
        </div>
      </div>
      <div>
        <h3 className={h}>{tx('النوع', 'Type')}</h3>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => f.set({ tag: f.tag === t.id ? null : t.id })}
              className={cn('rounded-full border px-3 py-1 text-caption font-medium transition-colors', f.tag === t.id ? 'border-brand bg-mint text-mint-ink' : 'border-line text-muted hover:border-ink hover:text-ink')}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ShopView() {
  const { tx, nm } = useLang();
  const store = useStore();
  const f = useFilters();
  const [sheet, setSheet] = useState(false);
  const [local, setLocal] = useState(f.q);

  const base = useMemo(() => {
    let list = store.products.filter((p) => matches(p, f.q));
    if (f.offers) list = list.filter((p) => p.variants.some((v) => store.price(p, v).was));
    if (f.stock) list = list.filter((p) => p.variants.some((v) => v.stock > 0));
    if (f.tag) list = list.filter((p) => p.tag === f.tag);
    if (f.band) {
      const b = BANDS.find((x) => x.id === f.band);
      if (b) list = list.filter((p) => {
        const pr = store.price(p, p.variants[0]).price;
        return pr >= b.min && pr < b.max;
      });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.products, store.now, f.q, f.offers, f.stock, f.tag, f.band]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: base.length };
    base.forEach((p) => (c[p.cat] = (c[p.cat] ?? 0) + 1));
    return c;
  }, [base]);

  const list = useMemo(() => {
    const l = f.cat ? base.filter((p) => p.cat === f.cat) : [...base];
    const pr = (p: Product) => store.price(p, p.variants[0]);
    const sorters: Record<Sort, (a: Product, b: Product) => number> = {
      reco: (a, b) => Number(!!pr(b).flash) - Number(!!pr(a).flash) || b.rating * b.reviews - a.rating * a.reviews,
      'price-asc': (a, b) => pr(a).price - pr(b).price,
      'price-desc': (a, b) => pr(b).price - pr(a).price,
      discount: (a, b) => (pr(b).off ?? 0) - (pr(a).off ?? 0),
      name: (a, b) => nm(a.name).localeCompare(nm(b.name)),
    };
    return l.sort(sorters[f.sort] ?? sorters.reco);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, f.cat, f.sort, nm, store.now]);

  const cat = store.categories.find((c) => c.id === f.cat);
  const title = f.q ? tx(`نتايج "${f.q}"`, `Results for "${f.q}"`) : f.offers && !cat ? tx('عروض النهاردة', 'Today’s offers') : cat ? nm(cat.name) : tx('كل المنتجات', 'All products');
  const active = [f.offers, f.stock, !!f.tag, !!f.band].filter(Boolean).length;

  return (
    <div className="wrap pt-6 lg:pt-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
        <div>
          <nav className="mb-2 flex items-center gap-1.5 text-caption text-subtle">
            <Link href="/" className="hover:text-ink">{tx('الرئيسية', 'Home')}</Link>
            <span>/</span>
            <span className="text-muted">{tx('المتجر', 'Shop')}</span>
          </nav>
          <h1 className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-tight text-ink">{title}</h1>
          <p className="mt-1 text-small text-muted">
            {cat && !f.q ? `${nm(cat.blurb)} · ` : ''}
            <bdi className="num">{list.length}</bdi> {tx('منتج', 'products')}
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              f.set({ q: local.trim() || null });
            }}
            className="relative hidden flex-1 sm:block sm:w-64"
          >
            <Search size={15} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
            <input value={local} onChange={(e) => setLocal(e.target.value)} placeholder={tx('دوّر في المتجر', 'Search the shop')} className="field h-11 ps-10" aria-label={tx('بحث', 'Search')} />
          </form>
          <button type="button" onClick={() => setSheet(true)} className="btn-line h-11 flex-1 px-4 text-small sm:flex-none lg:hidden">
            <SlidersHorizontal size={15} /> {tx('فلتر', 'Filters')}
            {active > 0 && <span className="num flex h-5 w-5 items-center justify-center rounded-full bg-brand text-micro text-brand-ink">{active}</span>}
          </button>
          <select value={f.sort} onChange={(e) => f.set({ sort: e.target.value === 'reco' ? null : e.target.value })} className="field h-11 w-auto flex-1 text-small sm:flex-none" aria-label={tx('ترتيب', 'Sort')}>
            <option value="reco">{tx('الأنسب ليك', 'Recommended')}</option>
            <option value="price-asc">{tx('السعر: من الأقل', 'Price: low to high')}</option>
            <option value="price-desc">{tx('السعر: من الأعلى', 'Price: high to low')}</option>
            <option value="discount">{tx('أكبر خصم', 'Biggest discount')}</option>
            <option value="name">{tx('الاسم', 'Name')}</option>
          </select>
        </div>
      </div>

      {/* Phones: aisles as a swipe row */}
      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden">
        {[{ id: '' as const, name: { ar: 'الكل', en: 'All' } }, ...store.categories].map((c) => (
          <button
            key={c.id || 'all'}
            type="button"
            onClick={() => f.set({ cat: c.id || null })}
            className={cn('shrink-0 rounded-full border px-4 py-2 text-small font-medium transition-colors', f.cat === c.id ? 'border-ink bg-ink text-surface' : 'border-line bg-surface text-muted')}
          >
            {nm(c.name)}
          </button>
        ))}
      </div>

      <div className="grid gap-10 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-[140px]">
            <FilterPanel f={f} counts={counts} />
          </div>
        </aside>
        <div>
          {(f.q || active > 0) && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {f.q && (
                <button type="button" onClick={() => { setLocal(''); f.set({ q: null }); }} className="flex items-center gap-1.5 rounded-full bg-raised px-3 py-1 text-caption font-medium text-ink">
                  “{f.q}” <X size={12} />
                </button>
              )}
              {active > 0 && (
                <button type="button" onClick={() => f.set({ offers: null, stock: null, tag: null, price: null })} className="text-caption font-semibold text-brand hover:underline">
                  {tx('امسح الفلاتر', 'Clear filters')}
                </button>
              )}
            </div>
          )}
          {!store.ready ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : list.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-4">
              {list.map((p, i) => (
                <ProductCard key={p.id} p={p} eager={i < 4} />
              ))}
            </div>
          ) : (
            <Empty
              icon={<SearchX size={24} />}
              title={tx('مفيش منتجات بالشكل ده', 'Nothing matches that')}
              sub={tx('جرّب تشيل فلتر أو تدوّر بكلمة تانية.', 'Try removing a filter or searching for something else.')}
              action={
                <button type="button" onClick={() => { setLocal(''); f.set({ q: null, offers: null, stock: null, tag: null, price: null, cat: null }); }} className="btn-line h-10 px-5 text-small">
                  {tx('اعرض كل المنتجات', 'Show everything')}
                </button>
              }
            />
          )}
        </div>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title={tx('فلتر', 'Filters')} footer={<button type="button" onClick={() => setSheet(false)} className="btn-brand h-12 w-full text-body">{tx(`اعرض ${list.length} منتج`, `Show ${list.length} products`)}</button>}>
        <FilterPanel f={f} counts={counts} />
      </Modal>
    </div>
  );
}
