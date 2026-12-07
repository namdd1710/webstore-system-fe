'use client';

import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { useDashboardStats } from '../../../application/use-admin-site';
import { authErrorMessage } from '../../../infrastructure/auth-api';
import { AdminError, AdminLoading } from '../../components/admin-feedback';
import { AdminPage } from '../../components/admin-page';

const cards = [
  { key: 'themes', label: 'Giao diện', icon: LayersOutlinedIcon },
  { key: 'newLeads', label: 'Đơn đặt mua mới', icon: ReceiptLongOutlinedIcon },
  { key: 'contacts', label: 'Liên hệ', icon: MailOutlineIcon },
] as const;

export default function DashboardPage() {
  const stats = useDashboardStats();

  return (
    <AdminPage
      title="Tổng quan"
      description="Theo dõi đơn đặt mua và hoạt động của kho giao diện."
      permission="dashboard:read"
    >
      <Button
        onClick={() => void stats.refetch()}
        disabled={stats.isFetching}
        startIcon={<RefreshIcon />}
        variant="outlined"
        sx={{ alignSelf: 'flex-start' }}
      >
        {stats.isFetching ? 'Đang tải…' : 'Làm mới'}
      </Button>
      {stats.isPending && <AdminLoading label="Đang tải số liệu tổng quan…" />}
      {stats.isError && (
        <AdminError
          title="Không tải được số liệu tổng quan"
          message={authErrorMessage(stats.error, 'Dữ liệu không hợp lệ. Vui lòng thử lại.')}
          onRetry={() => void stats.refetch()}
        />
      )}
      {stats.data && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
            gap: 2.5,
          }}
        >
          {cards.map(({ key, label, icon: Icon }) => (
            <Paper
              component="section"
              aria-labelledby={`stat-${key}`}
              variant="outlined"
              key={key}
              sx={{ p: 3 }}
            >
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                <Icon color="primary" />
                <Typography
                  id={`stat-${key}`}
                  component="h2"
                  variant="subtitle1"
                  color="text.secondary"
                >
                  {label}
                </Typography>
              </Stack>
              <Typography component="p" variant="h3" fontWeight={750}>
                {stats.data[key].toLocaleString('vi-VN')}
              </Typography>
            </Paper>
          ))}
        </Box>
      )}
    </AdminPage>
  );
}
