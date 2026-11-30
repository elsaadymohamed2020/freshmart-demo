'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BRAND, LANG_KEY, type L } from '@/config/brand';

export type Lang = 'ar' | 'en';
type Ctx = {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  /** Inline translation: tx('الطلبات', 'Orders'). */
  tx: (ar: string, en: string) => string;
  nm: (o: L) => string;
  /** "155 ج.م" / "EGP 155" — Western digits everywhere for clean prices and tables. */
  money: (n: number) => string;
  num: (n: number, digits?: number) => string;
  locale: string;
  /** "Today" / "Tue 2 Dec" style day label */
  dayLabel: (t: number) => string;
  /** 14:05 → "2:05 م" / "2:05 pm" */
  clock: (t: number) => string;
};

const LangCtx = createContext<Ctx | null>(null);

const INDIC = '٠١٢٣٤٥٦٧٨٩';
export const west = (s: string) => s.replace(/[٠-٩]/g, (d) => String(INDIC.indexOf(d))).replace(/٪/g, '%').replace(/٫/g, '.');

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar');
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'ar') setLangState(saved);
    } catch {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_KEY && (e.newValue === 'ar' || e.newValue === 'en')) setLangState(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {}
  }, []);
  const toggleLang = useCallback(() => setLang(lang === 'ar' ? 'en' : 'ar'), [lang, setLang]);
  const tx = useCallback((ar: string, en: string) => (lang === 'ar' ? west(ar) : en), [lang]);
  const nm = useCallback((o: L) => (lang === 'ar' ? west(o.ar) : o.en), [lang]);
  const num = useCallback((n: number, digits = 0) => n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 }), []);
  const money = useCallback(
    (n: number) => {
      const v = Math.round(n).toLocaleString('en-US');
      return lang === 'ar' ? `${v} ${BRAND.currency.ar}` : `EGP ${v}`;
    },
    [lang],
  );
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';
  const dayLabel = useCallback(
    (t: number) => {
      const d = new Date(t);
      const today = new Date();
      const tom = new Date();
      tom.setDate(today.getDate() + 1);
      const yest = new Date();
      yest.setDate(today.getDate() - 1);
      if (d.toDateString() === today.toDateString()) return lang === 'ar' ? 'النهاردة' : 'Today';
      if (d.toDateString() === tom.toDateString()) return lang === 'ar' ? 'بكرة' : 'Tomorrow';
      if (d.toDateString() === yest.toDateString()) return lang === 'ar' ? 'امبارح' : 'Yesterday';
      return west(d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }));
    },
    [lang, locale],
  );
  const clock = useCallback(
    (t: number) => {
      const d = new Date(t);
      const h = d.getHours();
      const m = String(d.getMinutes()).padStart(2, '0');
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return lang === 'ar' ? `⁦${h12}:${m}⁩ ${h < 12 ? 'ص' : 'م'}` : `${h12}:${m} ${h < 12 ? 'am' : 'pm'}`;
    },
    [lang],
  );

  const value = useMemo(
    () => ({ lang, dir: dir as 'rtl' | 'ltr', setLang, toggleLang, tx, nm, money, num, locale, dayLabel, clock }),
    [lang, dir, setLang, toggleLang, tx, nm, money, num, locale, dayLabel, clock],
  );
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang() {
  const c = useContext(LangCtx);
  if (!c) throw new Error('useLang outside LangProvider');
  return c;
}

/** Re-renders every `ms` so countdowns and live timers stay current. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
