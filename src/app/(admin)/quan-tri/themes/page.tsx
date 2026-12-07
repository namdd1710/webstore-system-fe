import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { ThemesManager } from '@/features/admin/presentation/components/themes-manager';

export default function ThemesPage() {
  return (
    <AdminPage
      title="Giao diện"
      description="Quản lý nội dung và trạng thái xuất bản giao diện."
      permission="theme:read"
    >
      <ThemesManager />
    </AdminPage>
  );
}
