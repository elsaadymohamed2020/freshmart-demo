import ProductView from '@/components/store/ProductView';
import { SEED_PRODUCTS } from '@/data/catalog';

export function generateStaticParams() {
  return SEED_PRODUCTS.map((p) => ({ id: p.id }));
}

export default function Page({ params }: { params: { id: string } }) {
  return <ProductView id={params.id} />;
}
