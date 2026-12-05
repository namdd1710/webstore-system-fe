import { Suspense } from 'react';
import { CatalogContent, CatalogSkeleton } from '../../components/catalog-content';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogContent categorySlug={slug} />
    </Suspense>
  );
}
