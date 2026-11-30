'use client';

import { useMemo, useState } from 'react';
import { ImagePlus, PackagePlus, Plus, Search, Trash2 } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Category, CatId, Product, Tag, Variant } from '@/store/types';
import { Badge, Drawer, Img, Iso, Modal, Segmented, Switch } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { Card, Field, Guard, PageHead, Table, td, th, useCan } from './ui';
import { cn, uid } from '@/lib/utils';

const TAGS: (Tag | '')[] = ['', 'seasonal', 'local', 'organic', 'new'];

function useTagText() {
  const { tx } = useLang();
  return (t: Tag | '') => (t ? { seasonal: tx('موسمي', 'In season'), organic: tx('عضوي', 'Organic'), new: tx('جديد', 'New'), local: tx('بلدي', 'Local') }[t] : tx('بدون', 'None'));
}

function ProductEditor({ p, onClose, isNew }: { p: Product; onClose: () => void; isNew?: boolean }) {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const toast = useToast();
  const tagText = useTagText();
  const { edit } = useCan('products');
  const [d, setD] = useState<Product>(() => structuredClone(p));
  const [pick, setPick] = useState(false);
  const images = Array.from(new Set((store.s.products ?? []).map((x) => x.img)));
  const setV = (i: number, patch: Partial<Variant>) => setD((x) => ({ ...x, variants: x.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));
  const valid = d.name.ar.trim() && d.name.en.trim() && d.variants.length > 0 && d.variants.every((v) => v.price > 0 && v.label.ar.trim());

  const save = () => {
    if (!valid) return;
    if (isNew) store.addProduct(d);
    else {
      store.updateProduct(d.id, { ...d });
    }
    toast(isNew ? tx('المنتج اتضاف وظاهر في المتجر', 'Product added and live in the store') : tx('اتحفظ — المتجر اتحدّث', 'Saved — the store is updated'));
    onClose();
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={620}
      title={isNew ? tx('منتج جديد', 'New product') : nm(p.name)}
      footer={
        edit && (
          <div className="flex gap-2">
            <button type="button" onClick={save} disabled={!valid} className="btn-brand h-11 flex-1 text-small">{tx('احفظ', 'Save')}</button>
            <button type="button" onClick={onClose} className="btn-line h-11 px-5 text-small">{tx('إلغاء', 'Cancel')}</button>
          </div>
        )
      }
    >
      <fieldset disabled={!edit} className="space-y-6 p-5">
        <div className="flex items-start gap-4">
          <button type="button" onClick={() => setPick(true)} className="group tile relative h-24 w-24 shrink-0 rounded-2xl">
            <Img src={d.img} alt="" />
            <span className="absolute inset-0 flex items-center justify-center bg-ink/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
              <ImagePlus size={20} />
            </span>
          </button>
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Field label={tx('الاسم بالعربي', 'Name (Arabic)')}>
              <input dir="rtl" value={d.name.ar} onChange={(e) => setD({ ...d, name: { ...d.name, ar: e.target.value } })} className="field" />
            </Field>
            <Field label={tx('الاسم بالإنجليزي', 'Name (English)')}>
              <input dir="ltr" value={d.name.en} onChange={(e) => setD({ ...d, name: { ...d.name, en: e.target.value } })} className="field text-start" />
            </Field>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={tx('القسم', 'Category')}>
            <select value={d.cat} onChange={(e) => setD({ ...d, cat: e.target.value as CatId })} className="field">
              {store.categories.map((c) => <option key={c.id} value={c.id}>{nm(c.name)}</option>)}
            </select>
          </Field>
          <Field label={tx('علامة', 'Label')}>
            <select value={d.tag ?? ''} onChange={(e) => setD({ ...d, tag: (e.target.value || undefined) as Tag | undefined })} className="field">
              {TAGS.map((t) => <option key={t} value={t}>{tagText(t)}</option>)}
            </select>
          </Field>
          <Field label={tx('المورد', 'Supplier')}>
            <select value={d.supplier} onChange={(e) => setD({ ...d, supplier: e.target.value })} className="field">
              {store.s.suppliers.map((x) => <option key={x.id} value={x.id}>{nm(x.name)}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={tx('الوصف بالعربي', 'Description (Arabic)')}>
            <textarea dir="rtl" rows={3} value={d.desc.ar} onChange={(e) => setD({ ...d, desc: { ...d.desc, ar: e.target.value } })} className="field" />
          </Field>
          <Field label={tx('الوصف بالإنجليزي', 'Description (English)')}>
            <textarea dir="ltr" rows={3} value={d.desc.en} onChange={(e) => setD({ ...d, desc: { ...d.desc, en: e.target.value } })} className="field text-start" />
          </Field>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
          <span>
            <b className="block text-small font-semibold text-ink">{tx('ظاهر في المتجر', 'Visible in the store')}</b>
            <span className="text-caption text-subtle">{tx('لو قفلته المنتج يختفي من المتجر فوراً.', 'Turn off to hide it from the store instantly.')}</span>
          </span>
          <Switch on={d.active} onChange={(v) => setD({ ...d, active: v })} label={tx('ظاهر', 'Visible')} disabled={!edit} />
        </label>

        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-small font-semibold text-ink">{tx('الأحجام والأسعار', 'Sizes & prices')}</h3>
            <button
              type="button"
              onClick={() => setD({ ...d, variants: [...d.variants, { id: uid('v').slice(-5), label: { ar: '', en: '' }, sku: `${d.variants[0]?.sku.split('-').slice(0, 2).join('-') ?? 'NEW'}-${d.variants.length + 1}`, price: 0, cost: 0, stock: 0, min: 5 }] })}
              className="btn-line h-8 px-3 text-caption"
            >
              <Plus size={13} /> {tx('حجم', 'Size')}
            </button>
          </div>
          <div className="space-y-3">
            {d.variants.map((v, i) => (
              <div key={v.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Field label={tx('الحجم (عربي)', 'Size (Ar)')}>
                    <input dir="rtl" value={v.label.ar} onChange={(e) => setV(i, { label: { ...v.label, ar: e.target.value } })} className="field h-10 text-small" />
                  </Field>
                  <Field label={tx('الحجم (إنجليزي)', 'Size (En)')}>
                    <input dir="ltr" value={v.label.en} onChange={(e) => setV(i, { label: { ...v.label, en: e.target.value } })} className="field h-10 text-start text-small" />
                  </Field>
                  <Field label="SKU" className="col-span-2">
                    <input dir="ltr" value={v.sku} onChange={(e) => setV(i, { sku: e.target.value.toUpperCase() })} className="field num h-10 text-start text-small" />
                  </Field>
                  <Field label={tx('السعر', 'Price')}>
                    <input type="number" min={0} value={v.price} onChange={(e) => setV(i, { price: +e.target.value })} className="field num h-10 text-small" />
                  </Field>
                  <Field label={tx('قبل الخصم', 'Compare at')} hint={v.was && v.was > v.price ? tx(`خصم ${Math.round((1 - v.price / v.was) * 100)}%`, `${Math.round((1 - v.price / v.was) * 100)}% off`) : undefined}>
                    <input type="number" min={0} value={v.was ?? ''} placeholder="—" onChange={(e) => setV(i, { was: e.target.value ? +e.target.value : undefined })} className="field num h-10 text-small" />
                  </Field>
                  <Field label={tx('التكلفة', 'Cost')} hint={v.price ? tx(`هامش ${Math.round((1 - v.cost / v.price) * 100)}%`, `${Math.round((1 - v.cost / v.price) * 100)}% margin`) : undefined}>
                    <input type="number" min={0} value={v.cost} onChange={(e) => setV(i, { cost: +e.target.value })} className="field num h-10 text-small" />
                  </Field>
                  <Field label={tx('الحد الأدنى', 'Min stock')}>
                    <input type="number" min={0} value={v.min} onChange={(e) => setV(i, { min: +e.target.value })} className="field num h-10 text-small" />
                  </Field>
                </div>
                <div className="mt-3 flex items-center justify-between text-caption text-subtle">
                  <span>
                    {tx('المخزون', 'In stock')}: <b className={cn('num font-semibold', v.stock <= v.min ? 'text-alert' : 'text-ink')}>{v.stock}</b> · {tx('يتعدّل من صفحة المخزون', 'adjust it in Inventory')}
                  </span>
                  {d.variants.length > 1 && (
                    <button type="button" onClick={() => setD({ ...d, variants: d.variants.filter((_, j) => j !== i) })} className="flex items-center gap-1 text-alert hover:underline">
                      <Trash2 size={12} /> {tx('شيل', 'Remove')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-caption text-subtle">{tx(`الأسعار بتتعرض للعميل زي ما هي، مثلاً ${money(d.variants[0]?.price ?? 0)}.`, `Customers see these prices as entered, e.g. ${money(d.variants[0]?.price ?? 0)}.`)}</p>
        </div>
      </fieldset>

      <Modal open={pick} onClose={() => setPick(false)} title={tx('اختار صورة', 'Choose a photo')} width={640}>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.map((src) => (
            <button key={src} type="button" onClick={() => { setD({ ...d, img: src }); setPick(false); }} className={cn('tile aspect-square rounded-xl ring-offset-2', d.img === src && 'ring-2 ring-brand')}>
              <Img src={src} alt="" />
            </button>
          ))}
        </div>
      </Modal>
    </Drawer>
  );
}

function CategoryEditor({ c, onClose }: { c: Category; onClose: () => void }) {
  const { tx } = useLang();
  const store = useStore();
  const toast = useToast();
  const [d, setD] = useState(c);
  return (
    <Modal
      open
      onClose={onClose}
      title={tx('تعديل القسم', 'Edit category')}
      width={520}
      footer={
        <button type="button" onClick={() => { store.updateCategory(c.id, d); toast(tx('القسم اتحفظ', 'Category saved')); onClose(); }} className="btn-brand h-11 w-full text-small">
          {tx('احفظ', 'Save')}
        </button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={tx('الاسم بالعربي', 'Name (Arabic)')}><input dir="rtl" value={d.name.ar} onChange={(e) => setD({ ...d, name: { ...d.name, ar: e.target.value } })} className="field" /></Field>
        <Field label={tx('الاسم بالإنجليزي', 'Name (English)')}><input dir="ltr" value={d.name.en} onChange={(e) => setD({ ...d, name: { ...d.name, en: e.target.value } })} className="field text-start" /></Field>
        <Field label={tx('سطر تعريفي (عربي)', 'Tagline (Arabic)')}><input dir="rtl" value={d.blurb.ar} onChange={(e) => setD({ ...d, blurb: { ...d.blurb, ar: e.target.value } })} className="field" /></Field>
        <Field label={tx('سطر تعريفي (إنجليزي)', 'Tagline (English)')}><input dir="ltr" value={d.blurb.en} onChange={(e) => setD({ ...d, blurb: { ...d.blurb, en: e.target.value } })} className="field text-start" /></Field>
      </div>
    </Modal>
  );
}

export default function ProductsView() {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const toast = useToast();
  const { edit } = useCan('products');
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [cat, setCat] = useState<CatId | 'all'>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [catOpen, setCatOpen] = useState<Category | null>(null);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (store.s.products ?? []).filter((p) => (cat === 'all' || p.cat === cat) && (!n || `${p.name.ar} ${p.name.en} ${p.variants.map((v) => v.sku).join(' ')}`.toLowerCase().includes(n)));
  }, [store.s.products, cat, q]);

  const newProduct = (): Product => ({
    id: uid('p'),
    cat: cat === 'all' ? 'vegetables' : cat,
    name: { ar: '', en: '' },
    desc: { ar: '', en: '' },
    img: '/images/products/tomato.jpg',
    variants: [{ id: '1kg', label: { ar: '١ كيلو', en: '1 kg' }, sku: `NEW-${Math.floor(Math.random() * 900 + 100)}-1KG`, price: 0, cost: 0, stock: 0, min: 10 }],
    rating: 5,
    reviews: 0,
    supplier: store.s.suppliers[0]?.id ?? '',
    active: true,
  });

  return (
    <Guard m="products">
      <PageHead
        title={tx('المنتجات والأقسام', 'Products & categories')}
        sub={<><bdi className="num">{store.s.products?.length ?? 0}</bdi> {tx('منتج', 'products')} · <bdi className="num">{store.s.products?.reduce((a, p) => a + p.variants.length, 0) ?? 0}</bdi> SKU</>}
        actions={
          <>
            <Segmented id="ptab" size="sm" value={tab} onChange={setTab} options={[{ value: 'products', label: tx('المنتجات', 'Products') }, { value: 'categories', label: tx('الأقسام', 'Categories') }]} />
            {edit && tab === 'products' && (
              <button type="button" onClick={() => { setIsNew(true); setOpen(newProduct()); }} className="btn-brand h-10 px-4 text-small">
                <PackagePlus size={16} /> {tx('منتج جديد', 'New product')}
              </button>
            )}
          </>
        }
      />

      {tab === 'products' ? (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search size={15} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('اسم أو SKU…', 'Name or SKU…')} className="field h-10 ps-10 text-small" />
            </div>
            <select value={cat} onChange={(e) => setCat(e.target.value as CatId | 'all')} className="field h-10 w-auto text-small">
              <option value="all">{tx('كل الأقسام', 'All categories')}</option>
              {store.categories.map((c) => <option key={c.id} value={c.id}>{nm(c.name)}</option>)}
            </select>
          </div>
          <div className="rounded-2xl border border-line bg-surface">
            <Table
              head={
                <>
                  <th className={th}>{tx('المنتج', 'Product')}</th>
                  <th className={th}>{tx('القسم', 'Category')}</th>
                  <th className={th}>{tx('الأحجام', 'Sizes')}</th>
                  <th className={th}>{tx('السعر', 'Price')}</th>
                  <th className={th}>{tx('المخزون', 'Stock')}</th>
                  <th className={cn(th, 'text-end')}>{tx('ظاهر', 'Visible')}</th>
                </>
              }
            >
              {list.map((p) => {
                const c = store.categories.find((x) => x.id === p.cat);
                const prices = p.variants.map((v) => v.price);
                const low = p.variants.some((v) => v.stock <= v.min);
                const discounted = p.variants.some((v) => v.was && v.was > v.price) || !!store.flashOf(p.id);
                return (
                  <tr key={p.id} className={cn('cursor-pointer transition-colors hover:bg-canvas', !p.active && 'opacity-55')} onClick={() => { setIsNew(false); setOpen(p); }}>
                    <td className={td}>
                      <span className="flex items-center gap-3">
                        <span className="tile h-11 w-11 shrink-0 rounded-xl"><Img src={p.img} alt="" /></span>
                        <span className="min-w-0">
                          <b className="block truncate font-semibold">{nm(p.name)}</b>
                          <Iso className="text-caption text-subtle">{p.variants[0]?.sku}</Iso>
                        </span>
                      </span>
                    </td>
                    <td className={cn(td, 'text-muted')}>{c ? nm(c.name) : ''}</td>
                    <td className={td}>
                      <span className="flex flex-wrap gap-1">{p.variants.map((v) => <span key={v.id} className="rounded-md bg-raised px-2 py-0.5 text-caption text-muted">{nm(v.label)}</span>)}</span>
                    </td>
                    <td className={cn(td, 'num')}>
                      {money(Math.min(...prices))}
                      {prices.length > 1 && <span className="text-subtle"> – {money(Math.max(...prices))}</span>}
                      {discounted && <Badge tone="promo" className="ms-2">{tx('عرض', 'Offer')}</Badge>}
                    </td>
                    <td className={td}>
                      <span className={cn('num font-semibold', low ? 'text-alert' : 'text-ink')}>{p.variants.reduce((a, v) => a + v.stock, 0)}</span>
                      {low && <span className="ms-2 text-caption text-alert">{tx('قليل', 'low')}</span>}
                    </td>
                    <td className={cn(td, 'text-end')} onClick={(e) => e.stopPropagation()}>
                      <Switch
                        on={p.active}
                        disabled={!edit}
                        label={tx('ظاهر في المتجر', 'Visible in store')}
                        onChange={(v) => {
                          store.updateProduct(p.id, { active: v });
                          toast(v ? tx(`${nm(p.name)} رجع للمتجر`, `${nm(p.name)} is back in the store`) : tx(`${nm(p.name)} اتشال من المتجر`, `${nm(p.name)} hidden from the store`));
                        }}
                      />
                    </td>
                  </tr>
                );
              })}
            </Table>
          </div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {store.categories.map((c) => {
            const items = (store.s.products ?? []).filter((p) => p.cat === c.id);
            return (
              <Card key={c.id} className="overflow-clip" body="p-0 sm:p-0">
                <span className="tile block aspect-[16/9]"><Img src={c.img} alt="" /></span>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <b className="block font-display text-body text-ink">{nm(c.name)}</b>
                      <span className="text-caption text-subtle">{nm(c.blurb)}</span>
                    </div>
                    <span className="num rounded-full bg-raised px-2.5 py-0.5 text-caption font-semibold text-muted">{items.length}</span>
                  </div>
                  <p className="mt-3 text-caption text-muted">
                    {items.filter((p) => p.active).length} {tx('ظاهر', 'visible')} · {items.reduce((a, p) => a + p.variants.length, 0)} SKU
                  </p>
                  {edit && <button type="button" onClick={() => setCatOpen(c)} className="btn-line mt-4 h-9 w-full text-caption">{tx('تعديل', 'Edit')}</button>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {open && <ProductEditor key={open.id} p={open} isNew={isNew} onClose={() => setOpen(null)} />}
      {catOpen && <CategoryEditor c={catOpen} onClose={() => setCatOpen(null)} />}
    </Guard>
  );
}
