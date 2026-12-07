import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { AuditLogs } from '@/features/admin/presentation/components/audit-logs';

export default function AuditPage() {
  return (
    <AdminPage
      title="Nhật ký hoạt động"
      description="Theo dõi các thao tác quản trị, tài nguyên và người thực hiện trong hệ thống."
      permission="audit:read"
    >
      <AuditLogs />
    </AdminPage>
  );
}
