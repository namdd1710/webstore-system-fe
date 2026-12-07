'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import {
  Alert,
  Avatar,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { AuthApiError, authErrorMessage, authRequest } from '../../infrastructure/auth-api';
import { setAccessToken } from '../../application/auth';
import { safeAdminPath } from '../../application/auth-config';

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const response = await authRequest<{ accessToken: string }>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) },
        { authenticated: false },
      );

      if (typeof response?.accessToken !== 'string' || !response.accessToken.trim()) {
        throw new Error('Missing access token');
      }

      await queryClient.cancelQueries({ queryKey: ['admin'] });
      queryClient.removeQueries({ queryKey: ['admin'] });
      setAccessToken(response.accessToken);
      router.replace(safeAdminPath(nextPath));
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof AuthApiError && cause.status === 401
          ? 'Email hoặc mật khẩu không đúng.'
          : cause instanceof AuthApiError && cause.status === 429
            ? 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.'
            : authErrorMessage(cause, 'Không thể đăng nhập. Vui lòng thử lại.'),
      );
      setSubmitting(false);
    }
  }

  return (
    <Container component="main" maxWidth="sm" sx={{ py: { xs: 6, md: 12 } }}>
      <Paper variant="outlined" sx={{ p: { xs: 3, sm: 5 } }}>
        <Stack spacing={2} alignItems="flex-start">
          <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.dark' }}>
            <LockOutlinedIcon />
          </Avatar>
          <Typography component="h1" variant="h4">
            Đăng nhập quản trị
          </Typography>
          <Typography color="text.secondary">
            Sử dụng tài khoản quản trị để quản lý kho giao diện và phân quyền.
          </Typography>
        </Stack>
        <Stack
          component="form"
          onSubmit={onSubmit}
          spacing={2.5}
          sx={{ mt: 4 }}
          aria-busy={submitting}
        >
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            required
          />
          <TextField
            label="Mật khẩu"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            required
          />
          <Button
            variant="contained"
            type="submit"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </Button>
          <Button component={Link} href="/" color="inherit">
            Về cửa hàng
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
