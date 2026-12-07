import { AdminPlaceholder } from '@/features/admin/presentation/components/admin-page';

export default function ContactRequestsPage() {
  return (
    <AdminPlaceholder
      title="Liên hệ"
      description="Quản lý yêu cầu tư vấn và thông tin liên hệ của khách hàng."
      permission="contact_request:read"
    />
  );
}
