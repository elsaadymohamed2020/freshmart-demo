'use client';

import { useEffect, useRef, type ImgHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Star, Trash2, X } from 'lucide-react';
import { useLang, useNow } from '@/lib/lang';
import { EASE, cn } from '@/lib/utils';

/* ---------- image ---------- */
export function Img({ className, alt = '', eager, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className={className} {...rest} />;
}

/* ---------- badges ---------- */
export type Tone = 'promo' | 'mint' | 'info' | 'ok' | 'alert' | 'neutral' | 'ink';
const TONE: Record<Tone, string> = {
  promo: 'bg-promo text-ink',
  mint: 'bg-mint text-mint-ink',
  info: 'bg-info-soft text-info',
  ok: 'bg-ok-soft text-ok',
  alert: 'bg-alert-soft text-alert',
  neutral: 'bg-raised text-muted',
  ink: 'bg-ink text-surface',
};
export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-micro font-semibold', TONE[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/* ---------- quantity stepper ---------- */
export function Stepper({
  value,
  onChange,
  max = 99,
  size = 'md',
  className,
  removable,
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  removable?: boolean;
}) {
  const { tx } = useLang();
  const h = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12' : 'h-10';
  const w = size === 'sm' ? 'w-8' : size === 'lg' ? 'w-12' : 'w-10';
  return (
    <div className={cn('inline-flex items-center rounded-full border border-line bg-surface', h, className)}>
      <button
        type="button"
        aria-label={tx('قلّل', 'Decrease')}
        onClick={() => onChange(value - 1)}
        className={cn('flex items-center justify-center rounded-full text-ink transition-colors hover:bg-raised', h, w)}
      >
        {removable && value <= 1 ? <Trash2 size={size === 'sm' ? 13 : 15} /> : <Minus size={size === 'sm' ? 13 : 15} />}
      </button>
      <span className={cn('num min-w-[1.75rem] text-center font-semibold text-ink', size === 'sm' ? 'text-small' : 'text-body')}>{value}</span>
      <button
        type="button"
        aria-label={tx('زوّد', 'Increase')}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={cn('flex items-center justify-center rounded-full text-ink transition-colors hover:bg-raised disabled:opacity-30', h, w)}
      >
        <Plus size={size === 'sm' ? 13 : 15} />
      </button>
    </div>
  );
}

/* ---------- segmented ---------- */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  id,
  className,
  size = 'md',
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  id: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div className={cn('no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn('relative whitespace-nowrap rounded-full font-medium', size === 'sm' ? 'px-3 py-1 text-caption' : 'px-4 py-1.5 text-small')}
        >
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          <span className={cn('relative z-10 transition-colors', value === o.value ? 'text-surface' : 'text-muted hover:text-ink')}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- switch ---------- */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 disabled:opacity-40', on ? 'bg-brand' : 'bg-line-strong')}
    >
      <span className={cn('absolute h-5 w-5 rounded-full bg-surface shadow transition-[inset-inline-start] duration-300 ease-out', on ? 'start-[1.375rem]' : 'start-0.5')} />
    </button>
  );
}

/* ---------- rating ---------- */
export function Rating({ value, count, className }: { value: number; count?: number; className?: string }) {
  const { tx } = useLang();
  return (
    <span className={cn('inline-flex items-center gap-1 text-caption text-muted', className)}>
      <Star size={13} className="fill-promo text-promo" />
      <b className="num font-semibold text-ink">{value.toFixed(1)}</b>
      {count != null && <span className="num">({count} {tx('تقييم', 'reviews')})</span>}
    </span>
  );
}

/* ---------- countdown ---------- */
export function Countdown({ to, className, compact }: { to: number; className?: string; compact?: boolean }) {
  const now = useNow(1000);
  const left = Math.max(0, to - now);
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  if (compact) return <span className={cn('num ltr', className)}>{`${p(h)}:${p(m)}:${p(s)}`}</span>;
  return (
    <span className={cn('ltr num inline-flex items-center gap-1', className)}>
      {[h, m, s].map((v, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <span className="opacity-50">:</span>}
          <span className="min-w-[2ch] rounded-md bg-ink px-1.5 py-0.5 text-center font-semibold text-surface">{p(v)}</span>
        </span>
      ))}
    </span>
  );
}

/* ---------- overlays ---------- */
function useOverlay(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const sbw = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (sbw > 0) root.style.paddingInlineEnd = `${sbw}px`;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), 60);
    return () => {
      clearTimeout(t);
      root.style.overflow = '';
      root.style.paddingInlineEnd = '';
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  return ref;
}

/** Side drawer from the inline-end edge (left in Arabic, right in English). */
export function Drawer({ open, onClose, title, children, footer, width = 440 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  const { dir, tx } = useLang();
  const ref = useOverlay(open, onClose);
  const from = dir === 'rtl' ? '-100%' : '100%';
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div aria-hidden className="absolute inset-0 bg-ink/40" onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            className="relative flex h-full w-full flex-col bg-canvas shadow-float"
            style={{ maxWidth: width }}
            initial={{ x: from }}
            animate={{ x: 0 }}
            exit={{ x: from }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="min-w-0 font-display text-[1.15rem] text-ink">{title}</div>
              <button type="button" onClick={onClose} aria-label={tx('اقفل', 'Close')} className="icon-btn h-9 w-9">
                <X size={16} />
              </button>
            </div>
            <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer && <div className="border-t border-line bg-surface p-5">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Centered dialog on desktop, bottom sheet on phones. */
export function Modal({ open, onClose, title, children, footer, width = 560 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  const { tx } = useLang();
  const ref = useOverlay(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div aria-hidden className="absolute inset-0 bg-ink/40" onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            className="relative flex max-h-[92svh] w-full flex-col rounded-t-3xl bg-canvas shadow-float sm:rounded-3xl"
            style={{ maxWidth: width }}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
              <div className="min-w-0 font-display text-[1.15rem] text-ink">{title}</div>
              <button type="button" onClick={onClose} aria-label={tx('اقفل', 'Close')} className="icon-btn h-9 w-9">
                <X size={16} />
              </button>
            </div>
            <div className="slim-scroll min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
            {footer && <div className="border-t border-line p-5 sm:px-6">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- empty state ---------- */
export function Empty({ icon, title, sub, action, className }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-mint-ink">{icon}</span>
      <h3 className="mt-4 font-display text-[1.1rem] text-ink">{title}</h3>
      {sub && <p className="mt-1 max-w-sm text-small text-muted">{sub}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Wraps a short LTR token (code, number, percentage) so it never reorders inside Arabic. */
export const Iso = ({ children, className }: { children: ReactNode; className?: string }) => <bdi className={cn('ltr whitespace-nowrap', className)}>{children}</bdi>;
