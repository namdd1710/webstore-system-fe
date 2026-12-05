import ThemeDetailPage from '@/features/catalog/presentation/pages/theme-detail/theme-detail-page';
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
    title: `${name} — Chi tiết giao diện`,
    description: `Khám phá giao diện ${name}, xem bộ sưu tập ảnh, bản demo và gửi yêu cầu tư vấn đặt mua.`,
  };
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <ThemeDetailPage params={params} />;
}
