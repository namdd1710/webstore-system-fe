import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { RolesList } from '@/features/admin/presentation/components/roles-list';

export default function RolesPage() {
  return (
    <AdminPage
      title="Vai trò & phân quyền"
      description="Xem vai trò và quản lý các quyền được gán cho từng vai trò."
      permission="role:manage"
    >
      <RolesList />
    </AdminPage>
  );
}
