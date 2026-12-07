'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import SendRounded from '@mui/icons-material/SendRounded';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { getApiErrorMessage } from '@/shared/infrastructure/http/api-client';
import {
  contactFormSchema,
  type ContactFormValues,
} from '@/features/storefront/application/form-schemas';
import { useCreateContactRequest } from '@/features/storefront/application/use-public-api';
import { FormSuccess, Honeypot } from '@/features/storefront/presentation/components/form-feedback';

const defaults: ContactFormValues = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
  website: '',
};
export function ContactForm() {
  const mutation = useCreateContactRequest();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: defaults,
  });
  const busy = isSubmitting || mutation.isPending;
  async function submit(values: ContactFormValues) {
    if (mutation.isPending) return;
    try {
      await mutation.mutateAsync({
        name: values.name,
        email: values.email,
        ...(values.phone ? { phone: values.phone } : {}),
        subject: values.subject,
        message: values.message,
      });
    } catch {
      /* Mutation state displays the error without clearing the form. */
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
    <Box
      component="form"
      onSubmit={handleSubmit(submit)}
      noValidate
      aria-label="Liên hệ tư vấn"
      aria-busy={busy}
    >
      <Box component="fieldset" disabled={busy} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Stack spacing={2.5}>
          <Honeypot registration={register('website')} />
          <TextField
            label="Họ và tên"
            required
            autoComplete="name"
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
              required
              autoComplete="email"
              {...register('email')}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
            <TextField
              label="Số điện thoại"
              type="tel"
              autoComplete="tel"
              {...register('phone')}
              error={Boolean(errors.phone)}
              helperText={errors.phone?.message || 'Không bắt buộc'}
            />
          </Box>
          <TextField
            label="Chủ đề"
            required
            {...register('subject')}
            error={Boolean(errors.subject)}
            helperText={errors.subject?.message}
          />
          <TextField
            label="Nội dung"
            required
            multiline
            rows={5}
            {...register('message')}
            error={Boolean(errors.message)}
            helperText={errors.message?.message || 'Mô tả dự án và điều bạn cần chúng tôi hỗ trợ.'}
          />
        </Stack>
      </Box>
      {mutation.isError && (
        <Alert severity="error" sx={{ mt: 2.5 }}>
          {getApiErrorMessage(mutation.error)} Bạn có thể gửi lại với thông tin đã nhập.
        </Alert>
      )}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', mt: 2.5, mb: 2 }}
      >
        Chúng tôi sử dụng thông tin bạn cung cấp để phản hồi yêu cầu tư vấn này.
      </Typography>
      <Button variant="contained" type="submit" disabled={busy} endIcon={<SendRounded />}>
        {busy ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu tư vấn'}
      </Button>
    </Box>
  );
}
