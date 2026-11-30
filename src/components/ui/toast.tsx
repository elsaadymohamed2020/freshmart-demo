'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Tag } from 'lucide-react';
import { EASE, cn } from '@/lib/utils';

type Tone = 'default' | 'alert' | 'promo';
type Item = { id: number; msg: string; tone: Tone; sub?: string };
type Push = (msg: string, opts?: { tone?: Tone; sub?: string; ms?: number }) => void;

const Ctx = createContext<Push>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const push = useCallback<Push>((msg, opts) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, msg, tone: opts?.tone ?? 'default', sub: opts?.sub }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), opts?.ms ?? 3200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[120] flex flex-col items-center gap-2 px-4 lg:bottom-8 lg:top-auto">
        <AnimatePresence>
          {items.map((i) => (
            <motion.div
              key={i.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EASE }}
              className={cn(
                'flex max-w-[92vw] items-center gap-3 rounded-2xl py-2.5 pe-5 ps-2.5 text-small shadow-float',
                i.tone === 'alert' ? 'bg-alert text-white' : i.tone === 'promo' ? 'bg-promo text-ink' : 'bg-ink text-surface',
              )}
            >
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', i.tone === 'promo' ? 'bg-ink/10' : 'bg-white/15')}>
                {i.tone === 'alert' ? <AlertTriangle size={15} /> : i.tone === 'promo' ? <Tag size={15} /> : <Check size={15} strokeWidth={2.5} />}
              </span>
              <span className="min-w-0">
                <b className="block font-semibold">{i.msg}</b>
                {i.sub && <span className="block text-caption opacity-80">{i.sub}</span>}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
