'use client';

import type { ReactNode } from 'react';
import { LangProvider } from '@/lib/lang';
import { StoreProvider } from '@/store/store';
import { ToastProvider } from '@/components/ui/toast';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <StoreProvider>
        <ToastProvider>{children}</ToastProvider>
      </StoreProvider>
    </LangProvider>
  );
}
