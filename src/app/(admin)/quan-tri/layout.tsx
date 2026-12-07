import AdminLayout from '@/features/admin/presentation/layouts/admin-layout';

export { metadata } from '@/features/admin/presentation/layouts/admin-layout';

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminLayout>{children}</AdminLayout>;
}
