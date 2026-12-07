import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { RequestsManager } from '@/features/admin/presentation/components/requests-manager';

export default function ContactRequestsPage() {
  return (
    <AdminPage
      title="Liên hệ"
      description="Quản lý yêu cầu tư vấn và thông tin liên hệ của khách hàng."
      permission="contact_request:read"
    >
      <RequestsManager kind="contact" />
    </AdminPage>
  );
}
