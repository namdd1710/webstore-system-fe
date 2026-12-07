import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { UsersManager } from '@/features/admin/presentation/components/users-manager';

export default function UsersPage() {
  return (
    <AdminPage
      title="Người dùng"
      description="Quản lý tài khoản quản trị và các vai trò được gán."
      permission="user:read"
    >
      <UsersManager />
    </AdminPage>
  );
}
