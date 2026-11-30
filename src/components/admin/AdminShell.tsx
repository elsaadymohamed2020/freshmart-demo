'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpLeft, BarChart3, Bell, Boxes, ChevronDown, LayoutDashboard, Menu, MoreHorizontal, Package, PackageX, ReceiptText,
  RotateCcw, ShieldCheck, Tags, Truck, Users, Warehouse, X,
} from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Module } from '@/store/types';
import { LogoMark } from '@/components/store/Logo';
import { Modal } from '@/components/ui/kit';
import { useToast } from '@/components/ui/toast';
import { useAgo } from './ui';
import { EASE, cn } from '@/lib/utils';

type NavItem = { href: string; m: Module; Icon: typeof LayoutDashboard; ar: string; en: string; tab?: boolean };
const NAV: { group: [string, string]; items: NavItem[] }[] = [
  {
    group: ['التشغيل', 'Operations'],
    items: [
      { href: '/admin', m: 'overview', Icon: LayoutDashboard, ar: 'نظرة عامة', en: 'Overview', tab: true },
      { href: '/admin/orders', m: 'orders', Icon: ReceiptText, ar: 'الطلبات', en: 'Orders', tab: true },
      { href: '/admin/inventory', m: 'inventory', Icon: Warehouse, ar: 'المخزون', en: 'Inventory', tab: true },
      { href: '/admin/delivery', m: 'delivery', Icon: Truck, ar: 'التوصيل', en: 'Delivery' },
    ],
  },
  {
    group: ['المتجر', 'Store'],
    items: [
      { href: '/admin/products', m: 'products', Icon: Package, ar: 'المنتجات', en: 'Products', tab: true },
      { href: '/admin/promotions', m: 'promotions', Icon: Tags, ar: 'العروض', en: 'Promotions' },
      { href: '/admin/suppliers', m: 'suppliers', Icon: Boxes, ar: 'الموردين', en: 'Suppliers' },
    ],
  },
  {
    group: ['الناس والأرقام', 'People & numbers'],
    items: [
      { href: '/admin/customers', m: 'customers', Icon: Users, ar: 'العملاء', en: 'Customers' },
      { href: '/admin/reports', m: 'reports', Icon: BarChart3, ar: 'التقارير', en: 'Reports' },
      { href: '/admin/staff', m: 'staff', Icon: ShieldCheck, ar: 'الفريق والصلاحيات', en: 'Staff & roles' },
    ],
  },
];
const ALL = NAV.flatMap((g) => g.items);
const isOn = (href: string, path: string | null) => (href === '/admin' ? path === '/admin' : !!path?.startsWith(href));

function ActingAs() {
  const { tx, nm } = useLang();
  const store = useStore();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const role = store.s.roles?.find((r) => r.id === store.actor?.role);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-xl border border-line bg-canvas p-2.5 text-start transition-colors hover:border-ink">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand font-display text-small text-brand-ink">{store.actor ? nm(store.actor.name).charAt(0) : '·'}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-micro text-subtle">{tx('داخل باسم', 'Acting as')}</span>
          <b className="block truncate text-small font-semibold text-ink">{store.actor ? nm(store.actor.name) : '—'}</b>
          <span className="block truncate text-caption text-muted">{role ? nm(role.name) : ''}</span>
        </span>
        <ChevronDown size={15} className="shrink-0 text-subtle" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={tx('جرّب الصلاحيات', 'Try the permissions')} width={480}>
        <p className="mb-4 text-small text-muted">{tx('اختار موظف وشوف اللوحة بعينه: الصفحات والأزرار بتتقفل حسب دوره.', 'Pick a team member to see the dashboard through their eyes: pages and actions lock to their role.')}</p>
        <ul className="space-y-1.5">
          {store.s.staff?.filter((x) => x.active && x.role !== 'courier').map((x) => {
            const r = store.s.roles.find((y) => y.id === x.role);
            const on = x.id === store.s.actingAs;
            return (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => {
                    store.setActingAs(x.id);
                    setOpen(false);
                    toast(tx(`داخل دلوقتي باسم ${nm(x.name)}`, `Now acting as ${nm(x.name)}`), { sub: r ? nm(r.name) : '' });
                  }}
                  className={cn('flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-start transition-colors', on ? 'border-brand bg-mint/50' : 'border-line hover:border-ink')}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint font-display text-small text-mint-ink">{nm(x.name).charAt(0)}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-small font-semibold text-ink">{nm(x.name)}</b>
                    <span className="text-caption text-subtle">{r ? nm(r.name) : ''}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Modal>
    </>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { tx, lang } = useLang();
  const pathname = usePathname();
  const store = useStore();
  const toast = useToast();
  const badge = (m: Module) => (m === 'orders' ? store.newOrderIds.length : m === 'inventory' ? store.lowStock.length : 0);
  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2.5 px-6 pb-5 pt-6">
        <LogoMark size={36} />
        <span className="leading-none">
          <span className={cn('block font-display text-[1.15rem] text-brand', lang === 'en' && 'tight')}>{tx('فريش مارت', 'FreshMart')}</span>
          <span className="mt-1 block text-micro font-medium text-subtle">{tx('لوحة الإدارة', 'Admin')}</span>
        </span>
      </Link>
      <nav className="slim-scroll flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {NAV.map((g) => {
          const items = g.items.filter((n) => store.can(n.m) !== 'none');
          if (!items.length) return null;
          return (
            <div key={g.group[1]}>
              <div className="px-3 pb-1.5 text-caption font-semibold text-subtle">{lang === 'ar' ? g.group[0] : g.group[1]}</div>
              <div className="space-y-0.5">
                {items.map((n) => {
                  const on = isOn(n.href, pathname);
                  const b = store.ready ? badge(n.m) : 0;
                  return (
                    <Link
                      key={n.href}
                      href={n.href}
                      onClick={onNavigate}
                      className={cn('relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-body transition-colors', on ? 'font-semibold text-brand-ink' : 'text-muted hover:bg-raised hover:text-ink')}
                    >
                      {on && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-brand" transition={{ type: 'spring', stiffness: 420, damping: 38 }} />}
                      <n.Icon size={18} strokeWidth={1.8} className="relative" />
                      <span className="relative flex-1">{lang === 'ar' ? n.ar : n.en}</span>
                      {b > 0 && (
                        <span className={cn('num relative rounded-full px-1.5 py-px text-micro font-bold', on ? 'bg-brand-ink text-brand' : n.m === 'inventory' ? 'bg-alert-soft text-alert' : 'bg-info text-white')}>{b}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="space-y-3 border-t border-line p-4">
        <ActingAs />
        <button
          type="button"
          onClick={() => {
            if (window.confirm(tx('ترجّع الديمو لأوله؟ كل الطلبات والتعديلات اللي اتعملت هتتمسح.', 'Reset the demo? Every order and change made here will be wiped.'))) {
              store.reset();
              toast(tx('الديمو رجع لأوله', 'Demo data reset'));
            }
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-caption font-semibold text-muted transition-colors hover:bg-raised hover:text-ink"
        >
          <RotateCcw size={13} /> {tx('رجّع الديمو لأوله', 'Reset demo')}
        </button>
      </div>
    </div>
  );
}

function Notifications() {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const router = useRouter();
  const ago = useAgo();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fresh = store.newOrderIds.map((id) => store.orderById(id)!).filter(Boolean);
  const alerts = store.lowStock.filter((x) => store.newAlerts.includes(x.v.sku));
  const count = fresh.length + alerts.length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    window.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label={tx('الإشعارات', 'Notifications')} aria-expanded={open} className="icon-btn relative h-10 w-10">
        <Bell size={18} />
        <AnimatePresence>
          {store.ready && count > 0 && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="num absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-alert px-1 text-micro font-bold text-white ring-2 ring-canvas">
              {count}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="absolute end-0 top-12 z-50 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-surface shadow-float"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <b className="text-body font-semibold text-ink">{tx('الإشعارات', 'Notifications')}</b>
              {count > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    store.markOrdersSeen();
                    store.markAlertsSeen();
                  }}
                  className="text-caption font-semibold text-brand hover:underline"
                >
                  {tx('علّم الكل كمقروء', 'Mark all read')}
                </button>
              )}
            </div>
            {count ? (
              <ul className="slim-scroll max-h-96 divide-y divide-line overflow-y-auto">
                {fresh.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        router.push(`/admin/orders?o=${o.id}`);
                      }}
                      className="flex w-full gap-3 px-4 py-3 text-start hover:bg-raised"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
                        <ReceiptText size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block text-small font-semibold text-ink">
                          {tx('طلب جديد', 'New order')} <bdi className="ltr">{o.id}</bdi>
                        </b>
                        <span className="block truncate text-caption text-muted">
                          {o.name} · <bdi className="num">{money(o.total)}</bdi>
                        </span>
                      </span>
                      <span className="shrink-0 text-micro text-subtle">{ago(o.createdAt, store.now)}</span>
                    </button>
                  </li>
                ))}
                {alerts.map(({ p, v }) => (
                  <li key={v.sku}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        router.push(`/admin/inventory?low=1`);
                      }}
                      className="flex w-full gap-3 px-4 py-3 text-start hover:bg-raised"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-alert-soft text-alert">
                        <PackageX size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block text-small font-semibold text-ink">{tx('مخزون قليل', 'Low stock')}</b>
                        <span className="block truncate text-caption text-muted">
                          {nm(p.name)} · {nm(v.label)} — {tx('فاضل', 'left:')} <bdi className="num font-semibold text-alert">{v.stock}</bdi>
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-10 text-center text-small text-muted">
                {tx('مفيش جديد.', 'You’re all caught up.')}
                <span className="mt-1.5 block text-caption text-subtle">{tx('اطلب حاجة من المتجر في تاب تاني وشوفها بتوصل هنا.', 'Place an order from the store in another tab and watch it land here.')}</span>
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Announces orders and stock alerts that arrive while the dashboard is open (other tabs included). */
function LiveAnnouncer() {
  const { tx, nm, money } = useLang();
  const store = useStore();
  const toast = useToast();
  const prevOrders = useRef<Set<string> | null>(null);
  const prevAlerts = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!store.ready) return;
    const ids = new Set(store.newOrderIds);
    if (prevOrders.current) {
      store.newOrderIds.filter((id) => !prevOrders.current!.has(id)).forEach((id) => {
        const o = store.orderById(id);
        if (o) toast(tx(`طلب جديد ${o.id}`, `New order ${o.id}`), { sub: `${o.name} · ${money(o.total)}`, ms: 5000 });
      });
    }
    prevOrders.current = ids;
  }, [store.ready, store.newOrderIds.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!store.ready) return;
    const now = new Set(store.newAlerts);
    if (prevAlerts.current) {
      store.lowStock.filter((x) => now.has(x.v.sku) && !prevAlerts.current!.has(x.v.sku)).forEach(({ p, v }) =>
        toast(tx(`مخزون قليل: ${nm(p.name)}`, `Low stock: ${nm(p.name)}`), { tone: 'alert', sub: tx(`${nm(v.label)} — فاضل ${v.stock} (الحد ${v.min})`, `${nm(v.label)} — ${v.stock} left (min ${v.min})`), ms: 6000 }),
      );
    }
    prevAlerts.current = now;
  }, [store.ready, store.newAlerts.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const { tx, lang, toggleLang, nm, locale } = useLang();
  const store = useStore();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [greet, setGreet] = useState('');

  useEffect(() => {
    const d = new Date();
    setGreet(`${d.getHours() < 12 ? tx('صباح الخير', 'Good morning') : tx('مساء الخير', 'Good evening')} · ${d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}`);
  }, [tx, locale]);
  useEffect(() => setDrawer(false), [pathname]);

  const tabs = ALL.filter((n) => n.tab && store.can(n.m) !== 'none').slice(0, 4);
  const moreOn = !tabs.some((t) => isOn(t.href, pathname));

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <LiveAnnouncer />
      <aside className="sticky top-0 hidden h-screen border-e border-line bg-surface lg:block">
        <SidebarBody />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-40 border-b border-line bg-canvas">
          <div className="flex h-16 items-center gap-2.5 px-4 sm:px-6 lg:px-10">
            <button type="button" onClick={() => setDrawer(true)} aria-label={tx('القائمة', 'Menu')} className="icon-btn lg:hidden">
              <Menu size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 lg:hidden">
                <LogoMark size={28} />
                <b className="font-display text-body text-brand">{tx('فريش مارت', 'FreshMart')}</b>
              </div>
              <div className="hidden truncate text-body text-muted lg:block">
                {greet}
                {store.actor && <>{tx('، ', ', ')}<b className="font-semibold text-ink">{nm(store.actor.name).split(' ')[0]}</b></>}
              </div>
            </div>
            <Notifications />
            <button type="button" onClick={toggleLang} className="h-10 rounded-full border border-line bg-surface px-3.5 text-small font-semibold text-ink transition-colors hover:border-ink">
              {lang === 'ar' ? 'EN' : 'ع'}
            </button>
            <Link href="/" className="btn-brand hidden h-10 px-4 text-small md:inline-flex">
              {tx('افتح المتجر', 'View store')} <ArrowUpLeft size={15} className="ltr:-scale-x-100" />
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-9">{children}</main>
      </div>

      {/* Phones: bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
          {tabs.map((n) => {
            const on = isOn(n.href, pathname);
            const b = store.ready ? (n.m === 'orders' ? store.newOrderIds.length : n.m === 'inventory' ? store.lowStock.length : 0) : 0;
            return (
              <Link key={n.href} href={n.href} className={cn('flex flex-col items-center gap-1 py-2.5 text-micro font-medium', on ? 'text-brand' : 'text-subtle')}>
                <span className={cn('relative flex h-7 w-12 items-center justify-center rounded-full transition-colors', on && 'bg-mint')}>
                  <n.Icon size={18} />
                  {b > 0 && <span className={cn('num absolute -top-1 end-1 rounded-full px-1 text-[0.6rem] font-bold text-white', n.m === 'inventory' ? 'bg-alert' : 'bg-info')}>{b}</span>}
                </span>
                {lang === 'ar' ? n.ar : n.en}
              </Link>
            );
          })}
          <button type="button" onClick={() => setDrawer(true)} className={cn('flex flex-col items-center gap-1 py-2.5 text-micro font-medium', moreOn ? 'text-brand' : 'text-subtle')}>
            <span className={cn('flex h-7 w-12 items-center justify-center rounded-full', moreOn && 'bg-mint')}>
              <MoreHorizontal size={18} />
            </span>
            {tx('المزيد', 'More')}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-[90] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
            <motion.aside
              className="absolute inset-y-0 start-0 w-[300px] max-w-[86vw] bg-surface shadow-float"
              initial={{ x: lang === 'ar' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '100%' : '-100%' }}
              transition={{ duration: 0.4, ease: EASE }}
            >
              <button type="button" onClick={() => setDrawer(false)} aria-label={tx('اقفل', 'Close')} className="icon-btn absolute end-4 top-6 z-10 h-9 w-9">
                <X size={16} />
              </button>
              <SidebarBody onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
