'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { settingsFormSchema } from '../../application/settings-form-schema';
import { adminSettingsKey } from '../../application/use-admin-site';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { saveSiteSettings, type SiteSettings } from '../../infrastructure/settings-api';

const fields = [
  { name: 'siteName', label: 'Tên website', type: 'text', autoComplete: 'organization' },
  { name: 'hotline', label: 'Hotline', type: 'tel', autoComplete: 'tel' },
  { name: 'email', label: 'Email liên hệ', type: 'email', autoComplete: 'email' },
] as const;

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const queryClient = useQueryClient();
  const { data: me, accessToken } = useMe();
  const canSave = hasPermission(me, 'setting:manage');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SiteSettings>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: settings,
    values: settings,
    resetOptions: { keepDirtyValues: true },
  });
  const mutation = useMutation({
    mutationFn: saveSiteSettings,
    onSuccess: async (_, values) => {
      await queryClient.cancelQueries({ queryKey: adminSettingsKey(accessToken) });
      queryClient.setQueryData(adminSettingsKey(accessToken), values);
      reset(values, { keepDirtyValues: false });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminSettingsKey(accessToken) }),
        queryClient.invalidateQueries({ queryKey: ['public', 'settings'] }),
      ]);
    },
  });
  const busy = isSubmitting || mutation.isPending;

  async function submit(values: SiteSettings) {
    if (!canSave || mutation.isPending) return;
    try {
      await mutation.mutateAsync(values);
    } catch {
      // Keep the entered values so a failed save can be retried.
    }
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 }, maxWidth: 720 }}>
      <Box component="form" noValidate onSubmit={handleSubmit(submit)} aria-busy={busy}>
        <Stack spacing={3}>
          <Typography component="h2" variant="h6">
            Thông tin cửa hàng
          </Typography>
          {fields.map(({ name, label, type, autoComplete }) => {
            const { ref, ...registration } = register(name);
            return (
              <TextField
                key={name}
                id={`setting-${name}`}
                label={label}
                type={type}
                autoComplete={autoComplete}
                required={name === 'siteName'}
                fullWidth
                disabled={busy || !canSave}
                {...registration}
                inputRef={ref}
                error={Boolean(errors[name])}
                helperText={errors[name]?.message}
              />
            );
          })}
          {mutation.isError && (
            <Alert severity="error">
              {authErrorMessage(mutation.error, 'Không lưu được cài đặt. Vui lòng thử lại.')}
            </Alert>
          )}
          {mutation.isSuccess && !isDirty && (
            <Alert severity="success" role="status">
              Đã lưu cài đặt cửa hàng.
            </Alert>
          )}
          <Stack direction="row" spacing={2}>
            <Button type="submit" variant="contained" disabled={!canSave || !isDirty || busy}>
              {busy ? 'Đang lưu…' : 'Lưu thay đổi'}
            </Button>
            <Button
              disabled={!isDirty || busy}
              onClick={() => {
                reset(settings, { keepDirtyValues: false });
                mutation.reset();
              }}
            >
              Hủy thay đổi
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Paper>
  );
}
