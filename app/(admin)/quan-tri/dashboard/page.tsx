import { AdminPlaceholder } from '@/components/admin/admin-page';

export default function DashboardPage() {
  return (
    <AdminPlaceholder
      title="Tổng quan"
      description="Theo dõi đơn đặt mua và hoạt động của kho giao diện."
      permission="dashboard:read"
    />
  );
}
