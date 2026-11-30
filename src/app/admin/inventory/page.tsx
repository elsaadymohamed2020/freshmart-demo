import { Suspense } from 'react';
import InventoryView from '@/components/admin/InventoryView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <InventoryView />
    </Suspense>
  );
}
