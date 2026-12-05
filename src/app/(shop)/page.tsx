import type { Metadata } from 'next';
import HomePage from '@/features/home/presentation/pages/home-page';

export const metadata: Metadata = {
  title: 'Tìm giao diện website phù hợp',
  description:
    'Khám phá giao diện website chọn lọc, xem demo trên nhiều thiết bị và gửi yêu cầu tư vấn triển khai.',
};

export default function Page() {
  return <HomePage />;
}
