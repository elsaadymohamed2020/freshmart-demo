'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useLang } from '@/lib/lang';
import { EASE, cn } from '@/lib/utils';

/* Single-series charts in the brand green: thin marks, 4px rounded data ends anchored to
   the baseline, 2px gaps, recessive grid, text in ink tokens, hover tooltip on every mark. */

const niceMax = (v: number) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => n <= x) ?? 10;
  return step * p;
};
const short = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}k` : String(Math.round(v)));

export type BarDatum = { key: string; label: string; axis?: string; value: number; tip?: ReactNode; emphasis?: boolean; partial?: boolean };

/** Vertical bars over time. Today's (partial) bar is drawn hollow so it never reads as a dip. */
export function Bars({ data, height = 220, format, className }: { data: BarDatum[]; height?: number; format: (v: number) => string; className?: string }) {
  const { dir } = useLang();
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const ticks = [0, max / 2, max];
  const every = Math.ceil(data.length / 7);
  return (
    <div className={cn('relative', className)}>
      <div className="flex gap-3">
        <div className="relative w-9 shrink-0" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="num absolute end-0 -translate-y-1/2 text-micro text-subtle" style={{ top: `${(1 - t / max) * 100}%` }}>
              {short(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1" style={{ height }} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <span key={t} className={cn('absolute inset-x-0 h-px', t === 0 ? 'bg-line-strong' : 'bg-line/70')} style={{ top: `${(1 - t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => (
              <div key={d.key} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${d.label}: ${format(d.value)}`}>
                <motion.div
                  className={cn(
                    'w-full rounded-t-[4px]',
                    d.partial ? 'border-2 border-b-0 border-brand bg-mint' : d.emphasis ? 'bg-brand' : 'bg-brand/75',
                    hover === i && !d.partial && 'bg-brand',
                  )}
                  initial={{ height: 0 }}
                  animate={{ height: `${(d.value / max) * 100}%` }}
                  transition={{ duration: 0.7, ease: EASE, delay: i * 0.012 }}
                />
              </div>
            ))}
          </div>
          {hover != null && data[hover] && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-caption text-surface shadow-lift"
              style={{ left: `${Math.min(90, Math.max(10, (dir === 'rtl' ? 1 - (hover + 0.5) / data.length : (hover + 0.5) / data.length) * 100))}%`, bottom: `${Math.min(88, (data[hover].value / max) * 100) + 4}%` }}
            >
              <span className="block opacity-70">{data[hover].label}</span>
              <b className="num block font-semibold">{format(data[hover].value)}</b>
              {data[hover].tip}
            </div>
          )}
        </div>
      </div>
      <div className="mt-2 flex gap-[2px] ps-12">
        {data.map((d, i) => (
          <span key={d.key} className="num flex-1 whitespace-nowrap text-center text-micro text-subtle">
            {i % every === 0 || i === data.length - 1 ? d.axis ?? d.label : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Ranked horizontal bars (magnitude, one hue), value labels in ink. */
export function HBars({ rows, format, max: maxIn }: { rows: { key: string; label: ReactNode; value: number; sub?: ReactNode }[]; format: (v: number) => string; max?: number }) {
  const max = maxIn ?? Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.key}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-small">
            <span className="min-w-0 truncate text-ink">{r.label}</span>
            <span className="num shrink-0 font-semibold text-ink">
              {format(r.value)}
              {r.sub && <span className="ms-1.5 font-normal text-subtle">{r.sub}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-raised">
            <motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} whileInView={{ width: `${(r.value / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE, delay: i * 0.05 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Spark({ values, className }: { values: number[]; className?: string }) {
  const w = 100;
  const h = 32;
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const pts = values.map((v, i) => [(i / Math.max(values.length - 1, 1)) * w, h - ((v - min) / (max - min || 1)) * (h - 6) - 3]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn('h-8 w-16 shrink-0 text-brand 2xl:w-24', className)} aria-hidden>
      <path d={`${d} L${w},${h} L0,${h} Z`} className="fill-current opacity-[0.08]" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Line + area over time with a crosshair tooltip. Follows reading direction (oldest at the start edge). */
export function LineArea({ data, height = 240, format }: { data: { key: string; label: string; value: number }[]; height?: number; format: (v: number) => string }) {
  const { dir } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const n = data.length;
  const W = 1000;
  const xs = (i: number) => {
    const x = (i / Math.max(n - 1, 1)) * W;
    return dir === 'rtl' ? W - x : x;
  };
  const ys = (v: number) => height - (v / max) * (height - 8) - 4;
  const path = useMemo(() => data.map((d, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(d.value).toFixed(1)}`).join(' '), [data, max, dir]); // eslint-disable-line react-hooks/exhaustive-deps
  const ticks = [0, max / 2, max];
  const every = Math.ceil(n / 6);
  return (
    <div>
      <div className="flex gap-3">
        <div className="relative w-9 shrink-0" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="num absolute end-0 -translate-y-1/2 text-micro text-subtle" style={{ top: ys(t) }}>
              {short(t)}
            </span>
          ))}
        </div>
        <div
          ref={ref}
          className="relative min-w-0 flex-1"
          style={{ height }}
          onMouseMove={(e) => {
            const r = ref.current!.getBoundingClientRect();
            let f = (e.clientX - r.left) / r.width;
            if (dir === 'rtl') f = 1 - f;
            setHover(Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))));
          }}
          onMouseLeave={() => setHover(null)}
        >
          <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible text-brand">
            {ticks.map((t) => (
              <line key={t} x1="0" x2={W} y1={ys(t)} y2={ys(t)} stroke={t === 0 ? 'rgb(var(--line-strong))' : 'rgb(var(--line))'} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={`${path} L${xs(n - 1)},${height} L${xs(0)},${height} Z`} className="fill-current opacity-[0.08]" />
            <path d={path} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            {hover != null && <line x1={xs(hover)} x2={xs(hover)} y1="0" y2={height} stroke="rgb(var(--ink))" strokeOpacity=".25" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
          </svg>
          {hover != null && (
            <>
              <span className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-brand" style={{ left: `${(xs(hover) / W) * 100}%`, top: ys(data[hover].value) }} />
              <div
                className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-caption text-surface shadow-lift"
                style={{ left: `${Math.min(88, Math.max(12, (xs(hover) / W) * 100))}%` }}
              >
                <span className="block opacity-70">{data[hover].label}</span>
                <b className="num block font-semibold">{format(data[hover].value)}</b>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="relative mt-2 h-4 ms-12">
        {data.map((d, i) =>
          i % every === 0 || i === n - 1 ? (
            <span key={d.key} className="num absolute -translate-x-1/2 whitespace-nowrap text-micro text-subtle" style={{ left: `${(xs(i) / W) * 100}%` }}>
              {d.label}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

/** Capacity meter: used / capacity with a full state. */
export function Meter({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = Math.min(100, (value / Math.max(max, 1)) * 100);
  return (
    <div className={cn('h-2 overflow-hidden rounded-full bg-raised', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-700', pct >= 100 ? 'bg-alert' : pct >= 80 ? 'bg-brand' : 'bg-brand/70')} style={{ width: `${pct}%` }} />
    </div>
  );
}
