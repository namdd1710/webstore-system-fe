import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { RoleDetail } from '@/features/admin/presentation/components/role-detail';

export default async function EditRolePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminPage
      title="Phân quyền vai trò"
      description="Chọn quyền theo nhóm và lưu thay đổi cho vai trò."
      permission="role:manage"
    >
      <RoleDetail roleId={id} />
    </AdminPage>
  );
}
