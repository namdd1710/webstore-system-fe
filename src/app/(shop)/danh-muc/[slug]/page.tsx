import CategoryPage from '@/features/catalog/presentation/pages/category/category-page';
import type { Metadata } from 'next';
import { slugLabel } from '@/features/catalog/presentation/shop-utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const name = slugLabel(slug);
  return {
    title: `Giao diện ${name}`,
    description: `Khám phá các mẫu website thuộc danh mục ${name}. Lọc theo giá, xem trước và yêu cầu tư vấn triển khai.`,
  };
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <CategoryPage params={params} />;
}
