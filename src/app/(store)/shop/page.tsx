import { Suspense } from 'react';
import ShopView from '@/components/store/ShopView';

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap min-h-[60vh] pt-10" />}>
      <ShopView />
    </Suspense>
  );
}
