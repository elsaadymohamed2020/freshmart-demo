/* Placeholder brand. Everything client-specific lives here so the demo can be re-skinned
   for a real store by editing one file. Phone numbers are demo numbers, never a real store's. */
export type L = { ar: string; en: string };

export const BRAND = {
  name: { ar: 'فريش مارت', en: 'FreshMart' } as L,
  tagline: { ar: 'سوبر ماركت أونلاين · طازة لحد بابك', en: 'Online supermarket · fresh to your door' } as L,
  city: { ar: 'القاهرة الكبرى', en: 'Greater Cairo' } as L,
  phone: '201000000000',
  phoneDisplay: '0100 000 0000',
  hotline: '19xxx',
  instapay: 'freshmart@instapay',
  currency: { ar: 'ج.م', en: 'EGP' } as L,
  freeDeliveryOver: 600,
  express: { minutes: 45, fee: 35 },
};

export const STORE_KEY = 'freshmart_demo_v1';
export const CART_KEY = 'freshmart_cart_v1';
export const LANG_KEY = 'freshmart_lang';
