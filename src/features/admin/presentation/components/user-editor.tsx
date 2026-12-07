'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { userFormSchema, type UserFormValues } from '../../application/user-form-schema';
import { refreshAdminUsers, useUserRoles } from '../../application/use-admin-users';
import { hasPermission, useMe } from '../../application/use-me';
import { AuthApiError, authErrorMessage } from '../../infrastructure/auth-api';
import { saveUser, type AdminUser } from '../../infrastructure/users-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';
import { CatalogTextField } from './catalog-form-controls';

export function UserEditor({
  user,
  onClose,
  onSaved,
}: {
  user: AdminUser | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const canSave = hasPermission(me, user ? 'user:update' : 'user:create');
  const roles = useUserRoles(canSave);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema(Boolean(user))),
    defaultValues: {
      email: user?.email ?? '',
      name: user?.name ?? '',
      password: '',
      roleIds: user?.roleIds ?? [],
      status: user?.status ?? 'active',
    },
  });
  const mutation = useMutation({
    mutationFn: (values: UserFormValues) => saveUser(user?.id, values),
    onSuccess: async () => {
      await refreshAdminUsers(queryClient);
      onSaved();
    },
  });
  const busy = isSubmitting || mutation.isPending;
  const canSubmit = Boolean(user) || (roles.isSuccess && roles.data.length > 0);
  const roleOptions = new Map((roles.data ?? []).map((role) => [role.id, role.name]));
  // Preserve assigned IDs even if roles cannot be loaded or a role has been removed.
  for (const id of user?.roleIds ?? []) {
    if (!roleOptions.has(id)) roleOptions.set(id, user?.roleNames[id] || id);
  }

  async function submit(values: UserFormValues) {
    if (!canSave || !canSubmit || mutation.isPending) return;
    try {
      await mutation.mutateAsync(values);
    } catch {
      // Keep the entered values; the mutation error is shown in the dialog.
    }
  }

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={busy ? undefined : onClose}
      aria-labelledby="user-editor-title"
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(submit)}
        aria-busy={busy}
        sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <DialogTitle id="user-editor-title">
          {user ? 'Sửa người dùng' : 'Tạo người dùng'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <CatalogTextField
              label="Tên người dùng"
              required
              autoFocus
              registration={register('name')}
              error={errors.name?.message}
              disabled={busy}
            />
            <CatalogTextField
              label="Email"
              type="email"
              autoComplete="off"
              required
              registration={register('email')}
              error={errors.email?.message}
              disabled={busy}
            />
            <CatalogTextField
              label={user ? 'Mật khẩu mới' : 'Mật khẩu'}
              type="password"
              autoComplete="new-password"
              required={!user}
              registration={register('password')}
              error={errors.password?.message}
              helperText={
                user
                  ? 'Để trống để giữ mật khẩu hiện tại. Từ 12 đến 72 ký tự.'
                  : 'Từ 12 đến 72 ký tự.'
              }
              disabled={busy}
            />
            {roles.isPending ? (
              <AdminLoading label="Đang tải danh sách vai trò…" />
            ) : roles.isError ? (
              <AdminError
                title="Không tải được vai trò"
                message={
                  roles.error instanceof AuthApiError && roles.error.status === 403
                    ? 'Bạn cần quyền role:manage để tải danh sách vai trò.'
                    : authErrorMessage(roles.error, 'Vui lòng thử tải lại danh sách vai trò.')
                }
                onRetry={() => void roles.refetch()}
              />
            ) : !roles.data.length ? (
              <AdminEmpty
                title="Chưa có vai trò"
                message="Cần có ít nhất một vai trò để tạo người dùng."
              />
            ) : null}
            <Controller
              name="roleIds"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <TextField
                  {...field}
                  inputRef={ref}
                  id="user-roles"
                  label="Vai trò"
                  select
                  required
                  disabled={busy || roles.isPending || roles.isError || !roleOptions.size}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message || 'Chọn ít nhất một vai trò.'}
                  slotProps={{
                    select: {
                      multiple: true,
                      renderValue: (selected) =>
                        (selected as string[]).map((id) => roleOptions.get(id) || id).join(', '),
                    },
                  }}
                >
                  {[...roleOptions].map(([id, name]) => (
                    <MenuItem key={id} value={id}>
                      {name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <Controller
              name="status"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <TextField
                  {...field}
                  inputRef={ref}
                  id="user-status"
                  label="Trạng thái"
                  select
                  required
                  disabled={busy}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                >
                  <MenuItem value="active">Hoạt động</MenuItem>
                  <MenuItem value="banned">Bị khóa</MenuItem>
                </TextField>
              )}
            />
            {mutation.isError && (
              <Alert severity="error">
                {authErrorMessage(mutation.error, 'Không lưu được người dùng. Vui lòng thử lại.')}
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          {canSave && (
            <Button type="submit" variant="contained" disabled={busy || !canSubmit}>
              {busy ? 'Đang lưu…' : 'Lưu người dùng'}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  );
}
