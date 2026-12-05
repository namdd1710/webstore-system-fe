'use client';

import { Button, Container, Stack, TextField, Typography } from '@mui/material';

export default function AdminLoginPage() {
  return (
    <Container component="main" maxWidth="xs" sx={{ py: 12 }}>
      <Typography component="h1" variant="h4">Đăng nhập quản trị</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>Đăng nhập dành riêng cho quản trị viên.</Typography>
      <Stack component="form" spacing={2} sx={{ mt: 3 }}>
        <TextField label="Email" type="email" autoComplete="email" required />
        <TextField label="Mật khẩu" type="password" autoComplete="current-password" required />
        <Button variant="contained" type="button">Đăng nhập</Button>
      </Stack>
    </Container>
  );
}
