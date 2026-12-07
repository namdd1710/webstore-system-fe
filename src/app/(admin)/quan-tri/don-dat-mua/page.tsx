import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { RequestsManager } from '@/features/admin/presentation/components/requests-manager';

export default function OrderRequestsPage() {
  return (
    <AdminPage
      title="Đơn đặt mua"
      description="Theo dõi và xử lý yêu cầu mua giao diện của khách hàng."
      permission="order_request:read"
    >
      <RequestsManager kind="order" />
    </AdminPage>
  );
}
