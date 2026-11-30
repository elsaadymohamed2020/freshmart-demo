import { Suspense } from 'react';
import OrdersView from '@/components/admin/OrdersView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <OrdersView />
    </Suspense>
  );
}
