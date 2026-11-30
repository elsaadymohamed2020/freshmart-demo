import type { Metadata, Viewport } from 'next';
import { Alexandria, IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import Providers from '@/components/Providers';

/* Plus Jakarta Sans sets Latin text and every digit; Arabic glyphs fall through to
   IBM Plex Sans Arabic (body) and Alexandria (display). No Latin fallback metrics are
   injected, so Arabic never renders in the Arial fallback. */
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap', adjustFontFallback: false });
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-plex-ar', display: 'swap', adjustFontFallback: false });
const alexandria = Alexandria({ subsets: ['arabic'], variable: '--font-alexandria', display: 'swap', adjustFontFallback: false });

export const metadata: Metadata = {
  title: 'فريش مارت | سوبر ماركت أونلاين — ديمو',
  description: 'ديمو سوبر ماركت أونلاين مصري: خضار وفاكهة طازة، توصيل في نفس اليوم، ودفع عند الاستلام أو إنستاباي. مع لوحة تحكم كاملة.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f7f3ea' };

/* Before first paint: apply the saved language so Arabic/English never flashes. */
const boot = `try{var l=localStorage.getItem('freshmart_lang');if(l==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr'}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={`${jakarta.variable} ${plex.variable} ${alexandria.variable}`}>
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
