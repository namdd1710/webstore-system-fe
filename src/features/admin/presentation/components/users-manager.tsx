'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import AddIcon from '@mui/icons-material/Add';
import {
  Alert,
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
import { refreshAdminUsers, useAdminUsers, useUserRoles } from '../../application/use-admin-users';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { deleteUser, type AdminUser } from '../../infrastructure/users-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';
import { CatalogDeleteDialog } from './catalog-form-controls';
import { UserEditor } from './user-editor';

export function UsersManager() {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const users = useAdminUsers();
  const roles = useUserRoles(hasPermission(me, 'role:manage'));
  const roleNames = new Map((roles.data ?? []).map((role) => [role.id, role.name]));
  const canCreate = hasPermission(me, 'user:create');
  const canUpdate = hasPermission(me, 'user:update');
  const canDelete = hasPermission(me, 'user:delete');
  const hasActions = canUpdate || canDelete;
  const [editor, setEditor] = useState<{ user: AdminUser | null } | null>(null);
  const [deleting, setDeleting] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const remove = useMutation({
    mutationFn: (user: AdminUser) => deleteUser(user.id),
    onSuccess: async () => {
      await refreshAdminUsers(queryClient);
      setDeleting(null);
      setNotice('Đã xóa người dùng.');
    },
  });

  function openEditor(user: AdminUser | null) {
    if (user ? !canUpdate : !canCreate) return;
    setNotice(null);
    setEditor({ user });
  }

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
        <Typography color="text.secondary" sx={{ alignSelf: { sm: 'center' } }}>
          {users.data ? `${users.data.length} người dùng` : 'Danh sách người dùng'}
        </Typography>
        {canCreate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => openEditor(null)}
            disabled={remove.isPending}
          >
            Tạo người dùng
          </Button>
        )}
      </Stack>
      {notice && (
        <Alert severity="success" role="status" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {users.isPending ? (
        <AdminLoading label="Đang tải danh sách người dùng…" />
      ) : users.isError ? (
        <AdminError
          title="Không tải được người dùng"
          message={authErrorMessage(
            users.error,
            'Dữ liệu người dùng không hợp lệ hoặc máy chủ chưa sẵn sàng.',
          )}
          onRetry={() => void users.refetch()}
        />
      ) : !users.data.length ? (
        <AdminEmpty
          title="Chưa có người dùng"
          message="Các tài khoản quản trị được tạo sẽ xuất hiện tại đây."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Danh sách người dùng quản trị" sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow>
                <TableCell>Người dùng</TableCell>
                <TableCell>Vai trò</TableCell>
                <TableCell>Trạng thái</TableCell>
                {hasActions && <TableCell align="right">Thao tác</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {users.data.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{ maxWidth: 400, overflowWrap: 'anywhere' }}
                  >
                    <Typography fontWeight={700}>{user.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {user.email}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 320, overflowWrap: 'anywhere' }}>
                    {user.roleIds
                      .map((id) => roleNames.get(id) || user.roleNames[id] || id)
                      .join(', ') || '—'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={user.status === 'active' ? 'Hoạt động' : 'Bị khóa'}
                      color={user.status === 'active' ? 'success' : 'default'}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  {hasActions && (
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {canUpdate && (
                          <Button
                            size="small"
                            aria-label={`Sửa người dùng ${user.name}`}
                            onClick={() => openEditor(user)}
                            disabled={remove.isPending}
                          >
                            Sửa
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="small"
                            color="error"
                            aria-label={`Xóa người dùng ${user.name}`}
                            disabled={remove.isPending}
                            onClick={() => {
                              if (!canDelete) return;
                              setNotice(null);
                              remove.reset();
                              setDeleting(user);
                            }}
                          >
                            Xóa
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {editor && (editor.user ? canUpdate : canCreate) && (
        <UserEditor
          user={editor.user}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setNotice('Đã lưu người dùng.');
          }}
        />
      )}
      {deleting && canDelete && (
        <CatalogDeleteDialog
          title={`Xóa người dùng “${deleting.name}”?`}
          message={`Tài khoản ${deleting.email} sẽ bị xóa khỏi hệ thống.`}
          busy={remove.isPending}
          error={
            remove.isError
              ? authErrorMessage(remove.error, 'Không xóa được người dùng. Vui lòng thử lại.')
              : undefined
          }
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            if (canDelete && !remove.isPending) remove.mutate(deleting);
          }}
        />
      )}
    </Stack>
  );
}
