import type { Metadata } from 'next';
import { LoginForm } from '@/components/admin/login-form';
import { safeAdminPath } from '@/lib/auth-config';

export const metadata: Metadata = { title: 'Đăng nhập quản trị | Kho Giao Diện' };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <LoginForm nextPath={safeAdminPath(typeof next === 'string' ? next : null)} />;
}
