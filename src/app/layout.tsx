import type { Metadata } from 'next';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: {
    default: 'Kho Giao Diện — Mẫu website cho ý tưởng của bạn',
    template: '%s | Kho Giao Diện',
  },
  description: 'Khám phá, xem trước và gửi yêu cầu tư vấn giao diện website.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
