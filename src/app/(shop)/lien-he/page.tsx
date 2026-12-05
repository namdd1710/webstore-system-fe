import ContactPage from '@/features/contact/presentation/pages/contact-page';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Liên hệ tư vấn website',
  description:
    'Chia sẻ nhu cầu của bạn để được tư vấn chọn giao diện, phạm vi và kế hoạch triển khai website.',
};

export default function Page() {
  return <ContactPage />;
}
