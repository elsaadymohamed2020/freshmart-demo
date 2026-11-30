'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Leaf, MapPin, Sprout, Truck, Wallet, Zap } from 'lucide-react';
import { SCENES } from '@/data/catalog';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import { nextSlot, slotLabel } from '@/lib/delivery';
import type { FlashSale, Product } from '@/store/types';
import { Countdown, Img } from '@/components/ui/kit';
import ProductCard, { CardSkeleton } from './ProductCard';
import { EASE, cn } from '@/lib/utils';

const rise = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.7, ease: EASE } };

export function SectionHead({ kicker, title, href, linkLabel, className }: { kicker?: string; title: ReactNode; href?: string; linkLabel?: string; className?: string }) {
  return (
    <div className={cn('mb-6 flex items-end justify-between gap-4', className)}>
      <div>
        {kicker && <span className="kicker">{kicker}</span>}
        <h2 className="mt-1.5 font-display text-[clamp(1.45rem,2.6vw,2.05rem)] leading-tight text-ink">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="group flex shrink-0 items-center gap-1 text-small font-semibold text-brand">
          {linkLabel}
          <ArrowLeft size={15} className="transition-transform group-hover:-translate-x-0.5 ltr:-scale-x-100 ltr:group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Horizontal product row: swipe on phones, arrow buttons on desktop. */
export function Shelf({ products, ready }: { products: Product[]; ready: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { dir, tx } = useLang();
  const scroll = (sign: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: sign * el.clientWidth * 0.8 * (dir === 'rtl' ? -1 : 1), behavior: 'smooth' });
  };
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:gap-5 lg:px-0">
        {ready
          ? products.map((p) => <ProductCard key={p.id} p={p} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-[23%] lg:w-[calc((100%-5*1.25rem)/6)]" />)
          : Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="w-[46%] shrink-0 sm:w-[31%] md:w-[23%] lg:w-[calc((100%-5*1.25rem)/6)]">
                <CardSkeleton />
              </div>
            ))}
      </div>
      {products.length > 6 && (
        <>
          <button type="button" onClick={() => scroll(-1)} aria-label={tx('السابق', 'Previous')} className="icon-btn absolute -start-5 top-[calc((100%-6rem)/2)] z-10 hidden h-11 w-11 -translate-y-1/2 shadow-lift lg:flex">
            {dir === 'rtl' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={tx('التالي', 'Next')} className="icon-btn absolute -end-5 top-[calc((100%-6rem)/2)] z-10 hidden h-11 w-11 -translate-y-1/2 shadow-lift lg:flex">
            {dir === 'rtl' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        </>
      )}
    </div>
  );
}

function Hero() {
  const { tx, lang, dayLabel, nm } = useLang();
  const store = useStore();
  const next = store.ready ? nextSlot(store.s, store.now) : null;
  const zone = store.zoneById(store.me.zone);
  return (
    <section className="wrap pt-4 lg:pt-8">
      <div className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-10">
        <motion.div initial={{ y: 12 }} animate={{ y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="flex flex-col justify-center lg:col-span-5 lg:py-8">
          <span className="kicker">
            <Sprout size={14} /> {tx('سوبر ماركت أونلاين · القاهرة الكبرى', 'Online supermarket · Greater Cairo')}
          </span>
          <h1 className="mt-4 font-display text-[clamp(2.25rem,5vw,3.9rem)] leading-[1.08] text-ink">
            {lang === 'ar' ? (
              <>
                طازة من مزارع مصر،
                <br />
                <span className="text-brand">لحد بابك النهاردة.</span>
              </>
            ) : (
              <>
                Fresh from Egyptian farms,
                <br />
                <span className="text-brand">at your door today.</span>
              </>
            )}
          </h1>
          <p className="mt-5 max-w-md text-lead text-muted">
            {tx(
              'خضار وفاكهة متقطفة الصبح، ألبان من الدلتا، وعيش طالع من الفرن. اطلب قبل الميعاد بساعة وادفع زي ما يريحك.',
              'Produce picked this morning, dairy from the Delta and bread straight from the oven. Order an hour ahead and pay the way you like.',
            )}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/shop" className="btn-brand h-12 px-7 text-body">
              {tx('ابدأ التسوق', 'Start shopping')}
            </Link>
            <Link href="/shop?offers=1" className="btn-line h-12 px-6 text-body">
              <span className="h-2 w-2 rounded-full bg-promo" /> {tx('عروض النهاردة', 'Today’s offers')}
            </Link>
          </div>
          <ul className="mt-9 grid max-w-md grid-cols-3 divide-x divide-line border-t border-line pt-5 rtl:divide-x-reverse">
            {[
              { Icon: Truck, t: tx('توصيل نفس اليوم', 'Same-day delivery') },
              { Icon: Leaf, t: tx('من المزرعة على طول', 'Straight from farms') },
              { Icon: Wallet, t: tx('ادفع عند الاستلام', 'Pay on delivery') },
            ].map(({ Icon, t }) => (
              <li key={t} className="flex flex-col gap-2 px-3 first:ps-0 last:pe-0">
                <Icon size={18} className="text-brand" />
                <span className="text-caption font-medium leading-snug text-ink">{t}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="relative lg:col-span-7">
          <div className="tile aspect-[4/3] rounded-[28px] sm:aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[520px] lg:rounded-[36px]">
            <Img src={SCENES.hero} alt={tx('خضار طازة', 'Fresh produce')} eager />
          </div>
          <div className="absolute bottom-4 start-4 end-4 flex items-center gap-3 rounded-2xl bg-surface p-3.5 shadow-lift sm:end-auto sm:min-w-[300px] lg:bottom-6 lg:start-6 lg:p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-ink">
              <Clock size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-caption text-subtle">
                {tx('أقرب ميعاد توصيل', 'Next delivery slot')}
                {zone && (
                  <>
                    {' · '}
                    <MapPin size={11} className="inline -translate-y-px" /> {nm(zone.name)}
                  </>
                )}
              </span>
              <b className="block font-display text-body text-ink">
                {next ? (
                  <>
                    {dayLabel(new Date(`${next.day}T12:00:00`).getTime())} <bdi className="num">{slotLabel(next.slot, lang)}</bdi>
                  </>
                ) : (
                  <span className="skeleton inline-block h-4 w-32 align-middle" />
                )}
              </b>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function FlashBand({ f, products }: { f: FlashSale; products: Product[] }) {
  const { tx, nm } = useLang();
  const list = products.slice(0, 4);
  return (
    <section className="wrap mt-16">
      <motion.div {...rise} className="grid gap-6 overflow-clip rounded-[28px] bg-promo-soft p-5 sm:p-7 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10 lg:p-9">
        <div className="flex flex-col">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-promo px-3 py-1 text-caption font-bold text-ink">
            <Zap size={13} className="fill-current" /> {tx('عرض لوقت محدود', 'Flash sale')}
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.6rem,2.8vw,2.3rem)] leading-tight text-ink">{nm(f.title)}</h2>
          <p className="mt-2 text-body text-promo-ink">
            {tx('خصم', 'Save')} <bdi className="num font-bold">{f.percent}%</bdi> {tx('على الأصناف دي لحد ما العرض يخلص.', 'on these until the timer runs out.')}
          </p>
          <div className="mt-5 lg:mt-auto">
            <span className="mb-2 block text-caption font-semibold text-promo-ink">{tx('بيخلص بعد', 'Ends in')}</span>
            <Countdown to={f.endsAt} className="text-lead" />
          </div>
        </div>
        <div className={cn('grid grid-cols-2 gap-4 lg:gap-5', list.length >= 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3')}>
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}

function Categories() {
  const { tx, nm } = useLang();
  const store = useStore();
  return (
    <section className="wrap mt-16">
      <SectionHead kicker={tx('الأقسام', 'Aisles')} title={tx('كل اللي بيتك محتاجه', 'Everything your kitchen needs')} href="/shop" linkLabel={tx('كل المنتجات', 'All products')} />
      <div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-8">
        {store.categories.map((c, i) => (
          <motion.div key={c.id} {...rise} transition={{ ...rise.transition, delay: i * 0.04 }}>
            <Link href={`/shop?cat=${c.id}`} className="group block text-center">
              <span className="tile block aspect-square rounded-2xl lg:rounded-3xl">
                <Img src={c.img} alt="" className="transition-transform duration-700 ease-out group-hover:scale-105" />
              </span>
              <span className="mt-2.5 block text-caption font-semibold leading-tight text-ink sm:text-small">{nm(c.name)}</span>
              <span className="mt-0.5 hidden text-micro text-subtle lg:block">{nm(c.blurb)}</span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function FarmStory() {
  const { tx } = useLang();
  const origins = [
    { img: '/images/products/tomato.jpg', t: tx('الفيوم', 'Fayoum'), s: tx('خضار وورقيات', 'Vegetables & greens'), href: '/shop?cat=vegetables' },
    { img: '/images/products/siwa-dates.jpg', t: tx('سيوة', 'Siwa'), s: tx('تمر وزيت زيتون', 'Dates & olive oil'), href: '/shop?cat=dates' },
    { img: '/images/products/orange-baladi.jpg', t: tx('النوبارية', 'Nubaria'), s: tx('موالح وفاكهة', 'Citrus & fruit'), href: '/shop?cat=fruits' },
  ];
  return (
    <section className="wrap mt-20">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <motion.div {...rise} className="tile aspect-[5/4] rounded-[28px] lg:rounded-[36px]">
          <Img src={SCENES.farm} alt={tx('مزرعة خضار', 'A vegetable farm')} />
        </motion.div>
        <motion.div {...rise}>
          <span className="kicker">
            <Leaf size={14} /> {tx('من المزارع المصرية', 'From Egyptian farms')}
          </span>
          <h2 className="mt-3 font-display text-[clamp(1.7rem,3.2vw,2.6rem)] leading-tight text-ink">{tx('بنشتري من المزارع على طول.', 'We buy straight from the farm.')}</h2>
          <p className="mt-4 max-w-lg text-lead text-muted">
            {tx(
              'بنتعامل مع مزارعين في الفيوم والنوبارية وسيوة من غير وسطا كتير. الخضار بيتقطف بالليل ويوصل مخزننا الفجر، فبيوصلك أطزج وبسعر أعدل.',
              'We work with growers in Fayoum, Nubaria and Siwa, with few middlemen. Produce is picked overnight and reaches our store by dawn, so it gets to you fresher and fairer-priced.',
            )}
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {origins.map((o) => (
              <li key={o.t}>
                <Link href={o.href} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 pe-3 transition-colors hover:border-ink sm:flex-col sm:items-start sm:p-3">
                  <span className="tile h-12 w-12 shrink-0 rounded-xl sm:h-auto sm:w-full sm:aspect-[4/3]">
                    <Img src={o.img} alt="" />
                  </span>
                  <span>
                    <b className="block font-display text-body text-ink">{o.t}</b>
                    <span className="text-caption text-subtle">{o.s}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

function TwinPromos() {
  const { tx } = useLang();
  const cards = [
    { img: SCENES.bakery, k: tx('المخبز', 'Bakery'), t: tx('طالع من الفرن الساعة ٧ الصبح', 'Out of the oven at 7 every morning'), href: '/shop?cat=bakery' },
    { img: SCENES.dates, k: tx('واحة سيوة', 'Siwa Oasis'), t: tx('تمر سيوي ومجدول ونخل بلدي', 'Siwa and Medjool dates'), href: '/shop?cat=dates' },
  ];
  return (
    <section className="wrap mt-20 grid gap-5 md:grid-cols-2">
      {cards.map((c) => (
        <motion.div key={c.href} {...rise}>
          <Link href={c.href} className="group relative block overflow-clip rounded-[28px]">
            <span className="tile block aspect-[16/11]">
              <Img src={c.img} alt="" className="transition-transform duration-1000 ease-out group-hover:scale-[1.03]" />
            </span>
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white sm:p-8">
              <span>
                <span className="text-caption font-semibold opacity-85">{c.k}</span>
                <span className="mt-1 block font-display text-[clamp(1.3rem,2.4vw,1.8rem)] leading-tight">{c.t}</span>
              </span>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform group-hover:scale-105">
                <ArrowLeft size={18} className="ltr:-scale-x-100" />
              </span>
            </span>
          </Link>
        </motion.div>
      ))}
    </section>
  );
}

function HowItWorks() {
  const { tx, money } = useLang();
  const steps = [
    { n: '01', t: tx('اختار طلباتك', 'Fill your basket'), s: tx('أكتر من ٥٠ صنف طازة، بالوزن اللي يناسبك.', '50+ fresh lines, in the size that suits you.') },
    { n: '02', t: tx('حدّد الميعاد', 'Pick a slot'), s: tx('النهاردة أو بكرة، كل ساعتين — أو سريع خلال ٤٥ دقيقة.', 'Today or tomorrow, every two hours — or express in 45 min.') },
    { n: '03', t: tx('استلم وادفع', 'Receive & pay'), s: tx('كاش عند الباب، إنستاباي، أو كارت.', 'Cash at the door, InstaPay, or card.') },
  ];
  return (
    <section className="wrap mt-20">
      <div className="rounded-[28px] bg-brand px-6 py-10 text-brand-ink sm:px-10 lg:px-14 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div>
            <span className="text-caption font-semibold text-mint-strong">{tx('إزاي بنوصّل', 'How delivery works')}</span>
            <h2 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.3rem)] leading-tight">{tx('من المخزن لمطبخك في نفس اليوم.', 'From our store to your kitchen, the same day.')}</h2>
            <p className="mt-4 text-small opacity-80">
              {tx('التوصيل مجاني للطلبات فوق', 'Free delivery on orders over')} <bdi className="num font-semibold">{money(600)}</bdi>
            </p>
          </div>
          <ol className="grid gap-8 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="border-t border-white/20 pt-5">
                <span className="num font-display text-[1.6rem] text-mint-strong">{s.n}</span>
                <h3 className="mt-3 font-display text-[1.15rem]">{s.t}</h3>
                <p className="mt-1.5 text-small leading-relaxed opacity-80">{s.s}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { tx } = useLang();
  const store = useStore();
  const pool = store.products;
  const picked = pool
    .filter((p) => p.cat === 'fruits' || p.cat === 'vegetables')
    .sort((a, b) => Number(!!b.tag) - Number(!!a.tag) || b.reviews - a.reviews)
    .slice(0, 12);
  const best = [...pool].sort((a, b) => b.reviews * b.rating - a.reviews * a.rating).slice(0, 12);
  const breakfast = ['feteer', 'baladi-bread', 'eggs', 'domiati', 'roumy', 'honey', 'tahini', 'fava', 'milk', 'croissant', 'butter', 'tea']
    .map((id) => store.productById(id))
    .filter((p): p is Product => !!p && p.active);
  const flash = [...store.liveFlash].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <>
      <Hero />
      {flash.map((f) => (
        <FlashBand key={f.id} f={f} products={f.pids.map((id) => store.productById(id)).filter((p): p is Product => !!p && p.active)} />
      ))}
      <Categories />
      <section className="wrap mt-20">
        <SectionHead kicker={tx('خضار وفاكهة', 'Produce')} title={tx('متقطفة النهاردة الصبح', 'Picked this morning')} href="/shop?cat=vegetables" linkLabel={tx('الخضار كله', 'All vegetables')} />
        <Shelf products={picked} ready={store.ready} />
      </section>
      <FarmStory />
      <section className="wrap mt-20">
        <SectionHead kicker={tx('الأكثر طلباً', 'Bestsellers')} title={tx('اللي الناس بترجعله كل أسبوع', 'What people reorder every week')} href="/shop" linkLabel={tx('شوف الكل', 'See all')} />
        <Shelf products={best} ready={store.ready} />
      </section>
      <TwinPromos />
      <section className="wrap mt-20">
        <SectionHead kicker={tx('فطار الجمعة', 'Weekend breakfast')} title={tx('فطار مصري على أصوله', 'A proper Egyptian breakfast')} />
        <Shelf products={breakfast} ready={store.ready} />
      </section>
      <HowItWorks />
    </>
  );
}
