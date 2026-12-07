import { AdminPlaceholder } from '@/features/admin/presentation/components/admin-page';

export default function UsersPage() {
  return (
    <AdminPlaceholder
      title="Người dùng"
      description="Quản lý tài khoản quản trị và các vai trò được gán."
      permission="user:read"
    />
  );
}
