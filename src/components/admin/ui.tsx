'use client';

import type { ReactNode } from 'react';
import { Eye, Lock } from 'lucide-react';
import { useLang } from '@/lib/lang';
import { useStore } from '@/store/store';
import type { Module, OrderStatus, PayMethod, PayStatus, POStatus } from '@/store/types';
import { Badge, Empty, type Tone } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

/* Four status tones across the whole admin:
   info (blue) = in progress · ok (green) = done/healthy · alert (red) = needs attention · neutral = inactive.
   Amber is never a status; it only marks promotions. */

export function useOrderText() {
  const { tx } = useLang();
  return (s: OrderStatus) =>
    ({ new: tx('جديد', 'New'), preparing: tx('بيتجهز', 'Preparing'), out: tx('خرج للتوصيل', 'Out for delivery'), delivered: tx('اتسلّم', 'Delivered'), cancelled: tx('ملغي', 'Cancelled') })[s];
}
export const ORDER_TONE: Record<OrderStatus, Tone> = { new: 'info', preparing: 'info', out: 'info', delivered: 'ok', cancelled: 'neutral' };

export function OrderPill({ s, fresh }: { s: OrderStatus; fresh?: boolean }) {
  const text = useOrderText();
  return (
    <Badge tone={ORDER_TONE[s]} dot className="text-caption">
      {text(s)}
      {fresh && <span className="ms-0.5 h-1.5 w-1.5 rounded-full bg-alert" />}
    </Badge>
  );
}

export function usePayText() {
  const { tx } = useLang();
  return {
    method: (m: PayMethod) => ({ cod: tx('كاش', 'Cash'), instapay: 'InstaPay', card: tx('كارت', 'Card') })[m],
    status: (s: PayStatus) => ({ cod: tx('يتحصّل عند التسليم', 'Collect on delivery'), awaiting: tx('مستني التحويل', 'Awaiting transfer'), paid: tx('مدفوع', 'Paid'), refunded: tx('اترد', 'Refunded') })[s],
  };
}
export const PAY_TONE: Record<PayStatus, Tone> = { cod: 'neutral', awaiting: 'alert', paid: 'ok', refunded: 'neutral' };

export function usePoText() {
  const { tx } = useLang();
  return (s: POStatus) => ({ draft: tx('مسودة', 'Draft'), sent: tx('اتبعت للمورد', 'Sent'), received: tx('اتستلم', 'Received'), cancelled: tx('ملغي', 'Cancelled') })[s];
}
export const PO_TONE: Record<POStatus, Tone> = { draft: 'neutral', sent: 'info', received: 'ok', cancelled: 'neutral' };

/* ---------- layout ---------- */
export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-tight text-ink">{title}</h1>
        {sub && <p className="mt-1 text-body text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, sub, action, children, className, body }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; body?: string }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-surface', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[1.08rem] text-ink">{title}</h2>}
            {sub && <p className="mt-0.5 text-small text-subtle">{sub}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn('p-5 sm:p-6', title && 'pt-4 sm:pt-4', body)}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, delta, foot, children }: { label: string; value: ReactNode; delta?: number | null; foot?: ReactNode; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="text-small font-medium text-muted">{label}</div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="num whitespace-nowrap font-display text-[1.6rem] leading-none text-ink">{value}</div>
        {children}
      </div>
      {(delta != null || foot) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-caption text-subtle">
          {delta != null && (
            <span className={cn('num rounded-full px-2 py-0.5 font-semibold', delta >= 0 ? 'bg-ok-soft text-ok' : 'bg-alert-soft text-alert')}>
              <bdi className="ltr">{delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(0)}%</bdi>
            </span>
          )}
          {foot}
        </div>
      )}
    </div>
  );
}

/* ---------- tables ---------- */
export const th = 'whitespace-nowrap px-4 py-3 text-start text-caption font-semibold text-subtle first:ps-5 last:pe-5';
export const td = 'px-4 py-3.5 align-middle text-small text-ink first:ps-5 last:pe-5';
export function Table({ head, children, className }: { head: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('slim-scroll overflow-x-auto', className)}>
      <table className="w-full min-w-[640px] border-collapse">
        <thead className="border-b border-line bg-canvas/60">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

/* ---------- permissions ---------- */
export function useCan(m: Module) {
  const store = useStore();
  const a = store.can(m);
  return { access: a, edit: a === 'edit', view: a !== 'none' };
}

export function Guard({ m, children }: { m: Module; children: ReactNode }) {
  const { tx, nm } = useLang();
  const store = useStore();
  const { access } = useCan(m);
  if (!store.ready) return <div className="space-y-4"><div className="skeleton h-10 w-64" /><div className="skeleton h-64 w-full rounded-2xl" /></div>;
  if (access === 'none') {
    const role = store.s.roles.find((r) => r.id === store.actor?.role);
    return (
      <Empty
        icon={<Lock size={24} />}
        title={tx('مش مسموح لك تشوف الصفحة دي', 'You don’t have access to this page')}
        sub={tx(`دورك الحالي (${role ? nm(role.name) : ''}) مالوش صلاحية هنا. غيّر "داخل باسم" من القائمة.`, `Your current role (${role ? nm(role.name) : ''}) has no access here. Switch “Acting as” in the menu.`)}
      />
    );
  }
  return (
    <>
      {access === 'view' && (
        <div className="mb-5 flex items-center gap-2 rounded-xl bg-info-soft px-4 py-2.5 text-small text-info">
          <Eye size={15} /> {tx('عرض بس — دورك الحالي مش بيسمح بالتعديل هنا.', 'View only — your current role can’t make changes here.')}
        </div>
      )}
      {children}
    </>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-caption text-subtle">{hint}</span>}
    </label>
  );
}

export function Initial({ name, className }: { name: string; className?: string }) {
  return <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint font-display text-small text-mint-ink', className)}>{name.trim().charAt(0)}</span>;
}

/** "12 min ago" style relative time. */
export function useAgo() {
  const { tx } = useLang();
  return (t: number, now = Date.now()) => {
    const m = Math.max(0, Math.round((now - t) / 60000));
    if (m < 1) return tx('دلوقتي', 'just now');
    if (m < 60) return tx(`من ${m} د`, `${m} min ago`);
    const h = Math.floor(m / 60);
    if (h < 24) return tx(`من ${h} س`, `${h} h ago`);
    const d = Math.floor(h / 24);
    return tx(`من ${d} يوم`, `${d} d ago`);
  };
}
