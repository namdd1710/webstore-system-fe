import type { Metadata } from 'next';
import ThemeCatalogPage from '@/features/catalog/presentation/pages/theme-catalog/theme-catalog-page';

export const metadata: Metadata = {
  title: 'Kho giao diện website',
  description:
    'Tìm kiếm và lọc mẫu website theo danh mục, mức giá. Trải nghiệm demo trước khi lựa chọn giao diện cho dự án của bạn.',
};

export default function Page() {
  return <ThemeCatalogPage />;
}
