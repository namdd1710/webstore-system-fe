import { Suspense } from 'react';
import { CatalogContent, CatalogSkeleton } from '../../components/catalog-content';

export default function ThemeCatalogPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogContent />
    </Suspense>
  );
}
