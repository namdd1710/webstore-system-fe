'use client';

import { Alert, Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { hasPermission, useMe } from '../../application/use-me';

interface AdminPageProps {
  title: string;
  description: string;
  permission: string;
  children?: React.ReactNode;
}

export function AdminPage({ title, description, permission, children }: AdminPageProps) {
  const { data: me } = useMe();

  return (
    <Stack spacing={3}>
      <Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <Typography component="h1" variant="h4" sx={{ flex: 1 }}>
            {title}
          </Typography>
          <Chip
            label={`Quyền: ${permission}`}
            variant="outlined"
            size="small"
            sx={{ alignSelf: 'flex-start' }}
          />
        </Stack>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {description}
        </Typography>
      </Box>
      {!hasPermission(me, permission) ? (
        <Alert severity="warning">Bạn cần quyền {permission} để truy cập khu vực này.</Alert>
      ) : (
        children
      )}
    </Stack>
  );
}

export function AdminPlaceholder(props: Omit<AdminPageProps, 'children'>) {
  return (
    <AdminPage {...props}>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography component="h2" variant="h6">
          Khu vực {props.title.toLocaleLowerCase('vi')}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Chức năng đang được xây dựng. Dữ liệu và thao tác quản lý sẽ được bổ sung tại đây.
        </Typography>
      </Paper>
    </AdminPage>
  );
}
