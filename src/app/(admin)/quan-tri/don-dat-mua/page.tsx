import { AdminPlaceholder } from '@/features/admin/presentation/components/admin-page';

export default function OrderRequestsPage() {
  return (
    <AdminPlaceholder
      title="Đơn đặt mua"
      description="Theo dõi và xử lý yêu cầu mua giao diện của khách hàng."
      permission="order_request:read"
    />
  );
}
