import PreviewPage from '@/features/preview/presentation/pages/preview-page';
import type { Metadata } from 'next';
import { slugLabel } from '@/features/catalog/presentation/shop-utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Xem trước ${slugLabel(slug)}`, robots: { index: false, follow: true } };
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <PreviewPage params={params} />;
}
