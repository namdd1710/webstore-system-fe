import { AdminPlaceholder } from '@/features/admin/presentation/components/admin-page';

export default function SettingsPage() {
  return (
    <AdminPlaceholder
      title="Cài đặt"
      description="Quản lý cấu hình hệ thống và thông tin cửa hàng."
      permission="setting:manage"
    />
  );
}
