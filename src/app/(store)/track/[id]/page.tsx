import { Suspense } from 'react';
import TrackView from '@/components/store/TrackView';

export default function Page({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<div className="wrap min-h-[60vh] pt-10" />}>
      <TrackView id={params.id} />
    </Suspense>
  );
}
