import { AdminPlaceholder } from '@/components/admin/admin-page';

export default function ThemesPage() {
  return (
    <AdminPlaceholder
      title="Giao diện"
      description="Quản lý nội dung và trạng thái xuất bản giao diện."
      permission="theme:read"
    />
  );
}
