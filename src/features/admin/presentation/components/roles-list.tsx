'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';
import { getRoles } from '../../infrastructure/roles-api';

export function RolesList() {
  const roles = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: ({ signal }) => getRoles(signal),
    retry: false,
  });

  if (roles.isPending) return <AdminLoading label="Đang tải danh sách vai trò…" />;
  if (roles.isError)
    return (
      <AdminError
        title="Không tải được vai trò"
        message={authErrorMessage(
          roles.error,
          'Dữ liệu vai trò không hợp lệ hoặc máy chủ chưa sẵn sàng.',
        )}
        onRetry={() => void roles.refetch()}
      />
    );
  if (!roles.data.length)
    return (
      <AdminEmpty
        title="Chưa có vai trò"
        message="Chưa có vai trò nào được cấu hình trong hệ thống."
      />
    );

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table aria-label="Danh sách vai trò quản trị" sx={{ minWidth: 640 }}>
        <TableHead>
          <TableRow>
            <TableCell>Vai trò</TableCell>
            <TableCell>Số quyền</TableCell>
            <TableCell>Số người dùng</TableCell>
            <TableCell align="right">Thao tác</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {roles.data.map((role) => (
            <TableRow key={role.id} hover>
              <TableCell component="th" scope="row">
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography fontWeight={700}>{role.name}</Typography>
                  {role.isSystem && <Chip label="Hệ thống" size="small" variant="outlined" />}
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {role.slug}
                </Typography>
                {role.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {role.description}
                  </Typography>
                )}
              </TableCell>
              <TableCell>{role.permissionIds.length}</TableCell>
              <TableCell>{role.userCount ?? '—'}</TableCell>
              <TableCell align="right">
                <Button
                  component={Link}
                  href={`/quan-tri/roles/${encodeURIComponent(role.id)}`}
                  variant="outlined"
                  size="small"
                >
                  {role.slug === 'super_admin' ? 'Xem quyền' : 'Phân quyền'}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
