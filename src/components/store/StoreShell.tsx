'use client';

import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Check, ChevronDown, Home, LayoutGrid, MapPin, ShoppingBag, User, UserRound } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import { nextSlot, slotLabel } from '@/lib/delivery';
import { Logo, LogoMark } from './Logo';
import SearchBox from './SearchBox';
import CartDrawer from './CartDrawer';
import { Modal } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

function LangToggle({ className }: { className?: string }) {
  const { lang, toggleLang } = useLang();
  return (
    <button type="button" onClick={toggleLang} className={cn('h-10 rounded-full px-3 text-small font-semibold text-ink transition-colors hover:bg-raised', className)} aria-label="Language">
      {lang === 'ar' ? 'EN' : 'ع'}
    </button>
  );
}

/** "Deliver to New Cairo · Today 5–7 pm" — opens the zone picker. */
function DeliverTo({ compact }: { compact?: boolean }) {
  const { tx, nm, lang, dayLabel } = useLang();
  const store = useStore();
  const [open, setOpen] = useState(false);
  const zone = store.zoneById(store.me.zone);
  const next = store.ready ? nextSlot(store.s, store.now) : null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="group flex min-w-0 items-center gap-2.5 rounded-full py-1 pe-2 text-start">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint text-mint-ink">
          <MapPin size={16} />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-micro text-subtle">{tx('التوصيل لـ', 'Deliver to')}</span>
          <span className="flex items-center gap-1 whitespace-nowrap text-small font-semibold text-ink">
            <span>{zone ? nm(zone.name) : '—'}</span>
            <ChevronDown size={14} className="shrink-0 text-subtle transition-transform group-hover:translate-y-px" />
          </span>
        </span>
        {!compact && next && (
          <span className="ms-3 hidden whitespace-nowrap border-s border-line ps-4 leading-tight 2xl:block">
            <span className="block text-micro text-subtle">{tx('أقرب ميعاد', 'Next slot')}</span>
            <span className="block text-small font-semibold text-ink">
              {dayLabel(new Date(`${next.day}T12:00:00`).getTime())} <bdi className="num">{slotLabel(next.slot, lang)}</bdi>
            </span>
          </span>
        )}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={tx('بنوصّل فين؟', 'Where do we deliver?')} width={520}>
        <p className="mb-4 text-small text-muted">{tx('اختار منطقتك عشان نوريك مواعيد التوصيل والمصاريف الصح.', 'Pick your area to see the right slots and delivery fee.')}</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {store.s.zones?.map((z) => (
            <li key={z.id}>
              <button
                type="button"
                disabled={!z.active}
                onClick={() => {
                  store.setMyZone(z.id);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start transition-colors disabled:opacity-50',
                  z.id === store.me.zone ? 'border-brand bg-mint/50' : 'border-line bg-surface hover:border-ink',
                )}
              >
                <span>
                  <b className="block text-small font-semibold text-ink">{nm(z.name)}</b>
                  <span className="text-caption text-subtle">
                    {z.active ? tx(`توصيل ${z.fee} ج.م · خلال ${z.eta} دقيقة`, `EGP ${z.fee} delivery · ${z.eta} min`) : tx('قريب', 'Coming soon')}
                  </span>
                </span>
                {z.id === store.me.zone && <Check size={16} className="text-brand" />}
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}

function CartButton({ className }: { className?: string }) {
  const { tx, money } = useLang();
  const store = useStore();
  const n = store.ready ? store.cartCount : 0;
  return (
    <button
      type="button"
      onClick={() => store.setCartOpen(true)}
      className={cn('relative flex h-11 items-center gap-2.5 rounded-full bg-brand ps-3.5 pe-4 text-brand-ink transition-colors hover:bg-brand-deep', className)}
      aria-label={tx('السلة', 'Cart')}
    >
      <span className="relative">
        <ShoppingBag size={18} />
        {n > 0 && <span className="num absolute -end-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-promo px-1 text-[0.625rem] font-bold text-ink ring-2 ring-brand">{n}</span>}
      </span>
      <span className="hidden text-small font-semibold sm:inline">{n > 0 ? <bdi className="num">{money(store.cartSubtotal)}</bdi> : tx('السلة', 'Cart')}</span>
    </button>
  );
}

function CategoryNav() {
  const { tx, nm } = useLang();
  const store = useStore();
  const pathname = usePathname();
  const params = useSearchParams();
  const cat = pathname === '/shop' ? params.get('cat') : null;
  const offers = pathname === '/shop' && params.get('offers') === '1';
  const item = (on: boolean) => cn('relative whitespace-nowrap px-1 py-3 text-small font-medium transition-colors', on ? 'text-ink' : 'text-muted hover:text-ink');
  return (
    <nav className="no-scrollbar -mx-1 flex items-center gap-6 overflow-x-auto px-1">
      <Link href="/shop" className={item(pathname === '/shop' && !cat && !offers)}>
        {tx('كل المنتجات', 'All products')}
        {pathname === '/shop' && !cat && !offers && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand" />}
      </Link>
      {store.categories.map((c) => (
        <Link key={c.id} href={`/shop?cat=${c.id}`} className={item(cat === c.id)}>
          {nm(c.name)}
          {cat === c.id && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand" />}
        </Link>
      ))}
      <Link href="/shop?offers=1" className={cn(item(offers), 'flex items-center gap-1.5')}>
        <span className="h-1.5 w-1.5 rounded-full bg-promo" />
        {tx('العروض', 'Offers')}
        {offers && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-promo" />}
      </Link>
    </nav>
  );
}

function Header() {
  const { tx, nm } = useLang();
  const store = useStore();
  const [stuck, setStuck] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <div ref={sentinel} aria-hidden className="h-px" />
      <header className={cn('sticky top-0 z-40 border-b bg-canvas transition-shadow', stuck ? 'border-line shadow-[0_8px_24px_-20px_rgb(24_35_29/0.5)]' : 'border-transparent')}>
        <div className="wrap">
          <div className="flex h-[68px] items-center gap-3 lg:gap-6">
            <Logo className="shrink-0" />
            <div className="hidden lg:block">
              <DeliverTo />
            </div>
            <SearchBox className="mx-auto hidden w-full max-w-[520px] md:block" />
            <div className="ms-auto flex items-center gap-1 md:ms-0">
              <LangToggle />
              <Link href="/account" className="hidden h-10 items-center gap-2 rounded-full px-3 text-small font-semibold text-ink hover:bg-raised sm:flex" aria-label={tx('حسابي', 'My account')}>
                <UserRound size={18} />
                <span className="hidden xl:inline">{store.ready ? nm(store.me.name).split(' ')[0] : tx('حسابي', 'Account')}</span>
              </Link>
              <CartButton className="ms-1" />
            </div>
          </div>
          <div className="pb-3 md:hidden">
            <SearchBox />
          </div>
          <div className="hidden border-t border-line lg:block">
            <Suspense fallback={<div className="h-11" />}>
              <CategoryNav />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}

function TopBar() {
  const { tx, money } = useLang();
  return (
    <div className="bg-brand-deep text-brand-ink">
      <div className="wrap flex h-9 items-center justify-between gap-4 text-caption">
        <p className="truncate opacity-90">
          <span className="hidden sm:inline">
            {tx('توصيل في نفس اليوم في القاهرة الكبرى', 'Same-day delivery across Greater Cairo')}
            <span className="mx-2 opacity-40">·</span>
          </span>
          <span className="sm:hidden">{tx('توصيل نفس اليوم', 'Same-day delivery')} · </span>
          {tx('مجاني للطلبات فوق', 'Free over')} <bdi className="num">{money(BRAND.freeDeliveryOver)}</bdi>
        </p>
        <div className="hidden shrink-0 items-center gap-5 sm:flex">
          <Link href="/account" className="opacity-80 transition-opacity hover:opacity-100">
            {tx('تتبّع طلبك', 'Track an order')}
          </Link>
          <Link href="/admin" className="font-semibold opacity-90 transition-opacity hover:opacity-100">
            {tx('لوحة التحكم ←', 'Admin dashboard →')}
          </Link>
        </div>
      </div>
    </div>
  );
}

function Footer() {
  const { tx, nm } = useLang();
  const store = useStore();
  return (
    <footer className="mt-20 bg-brand-deep text-brand-ink">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="bg-mint-strong" />
            <span className="font-display text-[1.25rem]">{nm(BRAND.name)}</span>
          </div>
          <p className="mt-4 max-w-xs text-small leading-relaxed opacity-75">
            {tx('سوبر ماركت أونلاين بيشتري مباشرة من مزارعين مصريين، ويوصّل في نفس اليوم.', 'An online supermarket buying straight from Egyptian growers, delivering the same day.')}
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-caption">
            {[tx('كاش عند الاستلام', 'Cash on delivery'), 'InstaPay', tx('كارت بنكي', 'Bank card')].map((x) => (
              <span key={x} className="rounded-full border border-white/20 px-3 py-1 opacity-90">{x}</span>
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-small font-semibold">{tx('الأقسام', 'Aisles')}</h4>
          <ul className="mt-4 space-y-2.5 text-small opacity-75">
            {store.categories.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link href={`/shop?cat=${c.id}`} className="hover:opacity-100 hover:underline">{nm(c.name)}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-small font-semibold">{tx('المساعدة', 'Help')}</h4>
          <ul className="mt-4 space-y-2.5 text-small opacity-75">
            <li><Link href="/account" className="hover:underline">{tx('طلباتي وتتبّع الطلب', 'My orders & tracking')}</Link></li>
            <li><Link href="/shop?offers=1" className="hover:underline">{tx('العروض', 'Offers')}</Link></li>
            <li><span>{tx('الخط الساخن', 'Hotline')} <bdi className="ltr num">{BRAND.hotline}</bdi></span></li>
          </ul>
        </div>
        <div>
          <h4 className="text-small font-semibold">{tx('بنوصّل لـ', 'We deliver to')}</h4>
          <p className="mt-4 text-small leading-relaxed opacity-75">{store.s.zones?.filter((z) => z.active).map((z) => nm(z.name)).join(tx('، ', ', '))}</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-5 text-caption opacity-70">
          <span>{tx('ديمو تجريبي — مفيش طلبات أو مدفوعات حقيقية.', 'Demo store — no real orders or payments.')}</span>
          <Link href="/admin" className="font-semibold hover:underline">{tx('افتح لوحة التحكم', 'Open the admin dashboard')}</Link>
        </div>
      </div>
    </footer>
  );
}

function MobileTabs() {
  const { tx } = useLang();
  const pathname = usePathname();
  const store = useStore();
  const n = store.ready ? store.cartCount : 0;
  const tabs = [
    { href: '/', label: tx('الرئيسية', 'Home'), Icon: Home, on: pathname === '/' },
    { href: '/shop', label: tx('الأقسام', 'Shop'), Icon: LayoutGrid, on: pathname?.startsWith('/shop') || pathname?.startsWith('/product') },
    { href: '#cart', label: tx('السلة', 'Cart'), Icon: ShoppingBag, on: false, cart: true },
    { href: '/account', label: tx('حسابي', 'Account'), Icon: User, on: pathname?.startsWith('/account') || pathname?.startsWith('/track') },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="grid grid-cols-4">
        {tabs.map((t) =>
          t.cart ? (
            <button key={t.href} type="button" onClick={() => store.setCartOpen(true)} className="flex flex-col items-center gap-1 py-2.5 text-micro font-medium text-subtle">
              <span className="relative flex h-7 w-12 items-center justify-center">
                <t.Icon size={19} />
                {n > 0 && <span className="num absolute -top-1 end-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-promo px-1 text-[0.6rem] font-bold text-ink">{n}</span>}
              </span>
              {t.label}
            </button>
          ) : (
            <Link key={t.href} href={t.href} className={cn('flex flex-col items-center gap-1 py-2.5 text-micro font-medium', t.on ? 'text-brand' : 'text-subtle')}>
              <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', t.on && 'bg-mint')}>
                <t.Icon size={19} />
              </span>
              {t.label}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}

export default function StoreShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const checkout = pathname?.startsWith('/checkout');
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <Header />
      <div className="wrap -mt-1 pb-1 lg:hidden">
        <DeliverTo compact />
      </div>
      <main className={cn('flex-1', !checkout && 'pb-20 lg:pb-0')}>{children}</main>
      <Footer />
      {!checkout && <MobileTabs />}
      <CartDrawer />
    </div>
  );
}
