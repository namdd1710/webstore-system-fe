import type { Metadata } from 'next';
import { LoginForm } from '../../components/login-form';
import { safeAdminPath } from '../../../application/auth-config';

export const metadata: Metadata = { title: 'Đăng nhập quản trị' };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <LoginForm nextPath={safeAdminPath(typeof next === 'string' ? next : null)} />;
}
