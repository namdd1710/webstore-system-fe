'use client';

import { useAdminSettings } from '../../../application/use-admin-site';
import { useMe } from '../../../application/use-me';
import { authErrorMessage } from '../../../infrastructure/auth-api';
import { AdminError, AdminLoading } from '../../components/admin-feedback';
import { AdminPage } from '../../components/admin-page';
import { SiteSettingsForm } from '../../components/site-settings-form';

export default function SettingsPage() {
  const settings = useAdminSettings();
  const { accessToken } = useMe();

  return (
    <AdminPage
      title="Cài đặt"
      description="Quản lý tên website và thông tin liên hệ hiển thị trên cửa hàng."
      permission="setting:manage"
    >
      {settings.isPending && <AdminLoading label="Đang tải cài đặt…" />}
      {settings.isError && (
        <AdminError
          title="Không tải được cài đặt"
          message={authErrorMessage(settings.error, 'Dữ liệu không hợp lệ. Vui lòng thử lại.')}
          onRetry={() => void settings.refetch()}
        />
      )}
      {settings.data && <SiteSettingsForm key={accessToken} settings={settings.data} />}
    </AdminPage>
  );
}
