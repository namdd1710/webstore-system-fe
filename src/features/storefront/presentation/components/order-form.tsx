'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import SendRounded from '@mui/icons-material/SendRounded';
import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import type { PublicTheme } from '@/features/catalog/infrastructure/public-api';
import { getApiErrorMessage } from '@/shared/infrastructure/http/api-client';
import { useCreateOrderRequest } from '../../application/use-public-api';
import { orderFormSchema, type OrderFormValues } from '../../application/form-schemas';
import { FormSuccess, Honeypot } from './form-feedback';

const defaults: OrderFormValues = {
  name: '',
  email: '',
  phone: '',
  company: '',
  budget: '',
  timeline: '',
  message: '',
  website: '',
};
export function OrderForm({ theme }: { theme: PublicTheme }) {
  const mutation = useCreateOrderRequest();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrderFormValues>({ resolver: zodResolver(orderFormSchema), defaultValues: defaults });
  const busy = isSubmitting || mutation.isPending;
  async function submit(values: OrderFormValues) {
    if (mutation.isPending) return;
    try {
      await mutation.mutateAsync({
        customer: {
          name: values.name,
          email: values.email,
          phone: values.phone,
          ...(values.company ? { company: values.company } : {}),
        },
        themeId: theme._id,
        themeName: theme.name,
        themeSlug: theme.slug,
        ...(values.budget ? { budget: Number(values.budget) } : {}),
        ...(values.timeline ? { timeline: values.timeline } : {}),
        ...(values.message ? { message: values.message } : {}),
        source: 'theme_detail',
      });
    } catch {
      /* Mutation state displays the error; keep the entered values for retry. */
    }
  }
  if (mutation.isSuccess)
    return (
      <FormSuccess
        code={mutation.data.code}
        onReset={() => {
          mutation.reset();
          reset(defaults);
        }}
      />
    );
  return (
    <Box component="form" onSubmit={handleSubmit(submit)} noValidate aria-label="Đặt mua giao diện">
      <Typography color="text.secondary" variant="body2" sx={{ mb: 3 }}>
        Bạn đang quan tâm <strong>{theme.name}</strong>. Để lại thông tin để được tư vấn phạm vi và
        báo giá triển khai.
      </Typography>
      <Box component="fieldset" disabled={busy} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Stack spacing={2.5}>
          <Honeypot registration={register('website')} />
          <TextField
            label="Họ và tên"
            autoComplete="name"
            required
            {...register('name')}
            error={Boolean(errors.name)}
            helperText={errors.name?.message}
          />
          <Box
            sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}
          >
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              required
              {...register('email')}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
            <TextField
              label="Số điện thoại"
              type="tel"
              autoComplete="tel"
              required
              {...register('phone')}
              error={Boolean(errors.phone)}
              helperText={errors.phone?.message}
            />
          </Box>
          <TextField
            label="Công ty (không bắt buộc)"
            autoComplete="organization"
            {...register('company')}
            error={Boolean(errors.company)}
            helperText={errors.company?.message}
          />
          <Box
            sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}
          >
            <TextField
              label="Ngân sách dự kiến (VNĐ)"
              {...register('budget')}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              error={Boolean(errors.budget)}
              helperText={errors.budget?.message || 'Không bắt buộc'}
            />
            <TextField
              select
              label="Thời gian triển khai"
              defaultValue=""
              {...register('timeline')}
              helperText="Không bắt buộc"
            >
              <MenuItem value="">Chưa xác định</MenuItem>
              <MenuItem value="asap">Sớm nhất có thể</MenuItem>
              <MenuItem value="2-4-weeks">Trong 2–4 tuần</MenuItem>
              <MenuItem value="1-3-months">Trong 1–3 tháng</MenuItem>
              <MenuItem value="flexible">Linh hoạt</MenuItem>
            </TextField>
          </Box>
          <TextField
            label="Chia sẻ thêm về nhu cầu"
            multiline
            rows={4}
            {...register('message')}
            error={Boolean(errors.message)}
            helperText={
              errors.message?.message ||
              'Tính năng, phong cách hoặc điều bạn muốn tùy chỉnh (không bắt buộc).'
            }
          />
        </Stack>
      </Box>
      {mutation.isError && (
        <Alert severity="error" sx={{ mt: 2.5 }}>
          {getApiErrorMessage(mutation.error)} Thông tin của bạn vẫn được giữ lại để gửi lại.
        </Alert>
      )}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mt: 2.5, mb: 2 }}
      >
        Thông tin được dùng để liên hệ tư vấn cho yêu cầu này. Gửi yêu cầu chưa phát sinh thanh
        toán.
      </Typography>
      <Button type="submit" variant="contained" disabled={busy} endIcon={<SendRounded />} fullWidth>
        {busy ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu đặt mua'}
      </Button>
    </Box>
  );
}
