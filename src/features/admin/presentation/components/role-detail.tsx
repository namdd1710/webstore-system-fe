'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';
import { AuthApiError, authErrorMessage } from '../../infrastructure/auth-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';
import { PermissionMatrix } from './permission-matrix';
import {
  getPermissions,
  getRole,
  updateRolePermissions,
  type Permission,
  type Role,
} from '../../infrastructure/roles-api';

export function RoleDetail({ roleId }: { roleId: string }) {
  const role = useQuery({
    queryKey: ['admin', 'roles', roleId],
    queryFn: ({ signal }) => getRole(roleId, signal),
    retry: false,
  });
  const permissions = useQuery({
    queryKey: ['admin', 'permissions'],
    queryFn: ({ signal }) => getPermissions(signal),
    retry: false,
  });

  if (role.isPending || permissions.isPending)
    return <AdminLoading label="Đang tải vai trò và danh sách quyền…" />;
  if (role.isError || permissions.isError) {
    const error = role.error ?? permissions.error;
    return (
      <AdminError
        title="Không tải được phân quyền"
        message={
          error instanceof AuthApiError && error.status === 404
            ? 'Không tìm thấy vai trò này.'
            : authErrorMessage(error, 'Dữ liệu phân quyền không hợp lệ hoặc máy chủ chưa sẵn sàng.')
        }
        onRetry={() => {
          void role.refetch();
          void permissions.refetch();
        }}
      />
    );
  }

  return <RolePermissionForm key={roleId} role={role.data} permissions={permissions.data} />;
}

function RolePermissionForm({ role, permissions }: { role: Role; permissions: Permission[] }) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState(role.permissionIds);
  const [savedIds, setSavedIds] = useState(role.permissionIds);
  const readonly = role.slug === 'super_admin';
  const changed =
    selectedIds.length !== savedIds.length || selectedIds.some((id) => !savedIds.includes(id));
  const mutation = useMutation({
    mutationFn: (ids: string[]) => updateRolePermissions(role.id, ids),
    onSuccess: (_, ids) => {
      setSavedIds([...ids]);
      queryClient.setQueryData<Role>(['admin', 'roles', role.id], {
        ...role,
        permissionIds: [...ids],
      });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'roles'], exact: true });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'me'] });
    },
  });

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!readonly && changed && !mutation.isPending && permissions.length)
      mutation.mutate(selectedIds);
  }

  return (
    <Stack component="form" spacing={3} onSubmit={save} aria-busy={mutation.isPending}>
      <Button
        component={Link}
        href="/quan-tri/roles"
        startIcon={<ArrowBackIcon />}
        sx={{ alignSelf: 'flex-start' }}
      >
        Danh sách vai trò
      </Button>
      <Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography component="h2" variant="h5">
            {role.name}
          </Typography>
          {role.isSystem && <Chip label="Hệ thống" size="small" variant="outlined" />}
        </Stack>
        {role.description && (
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {role.description}
          </Typography>
        )}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Đã chọn {selectedIds.length} quyền.
        </Typography>
      </Box>
      {readonly && (
        <Alert severity="info">
          Quyền của Super Admin được quản lý bởi hệ thống và không thể chỉnh sửa.
        </Alert>
      )}
      {mutation.isError && (
        <Alert severity="error">
          {authErrorMessage(mutation.error, 'Không lưu được thay đổi. Vui lòng thử lại.')}
        </Alert>
      )}
      {mutation.isSuccess && (
        <Alert severity="success" role="status">
          Đã cập nhật quyền cho vai trò.
        </Alert>
      )}
      {permissions.length ? (
        <PermissionMatrix
          permissions={permissions}
          selectedIds={selectedIds}
          disabled={readonly || mutation.isPending}
          onChange={(ids) => {
            mutation.reset();
            setSelectedIds(ids);
          }}
        />
      ) : (
        <AdminEmpty
          title="Chưa có quyền"
          message="Danh sách quyền đang trống. Bạn có thể quay lại sau khi hệ thống được cấu hình."
        />
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <Button
          type="submit"
          variant="contained"
          disabled={readonly || !changed || mutation.isPending || !permissions.length}
        >
          {mutation.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
        </Button>
        <Button
          type="button"
          variant="outlined"
          disabled={readonly || !changed || mutation.isPending}
          onClick={() => {
            setSelectedIds([...savedIds]);
            mutation.reset();
          }}
        >
          Hủy thay đổi
        </Button>
      </Stack>
    </Stack>
  );
}
