'use client';

import Link from 'next/link';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import { Alert, AlertTitle, Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import { getApiErrorMessage } from '@/shared/infrastructure/http/api-client';

export function QueryError({
  error,
  onRetry,
  title = 'Chưa thể tải nội dung',
}: {
  error: unknown;
  onRetry: () => void;
  title?: string;
}) {
  return (
    <Alert
      severity="warning"
      variant="outlined"
      sx={{ bgcolor: 'background.paper', alignItems: 'center' }}
      action={
        <Button color="inherit" onClick={onRetry} startIcon={<RefreshRounded />} size="small">
          Thử lại
        </Button>
      }
    >
      <AlertTitle>{title}</AlertTitle>
      {getApiErrorMessage(error)}
    </Alert>
  );
}

export function EmptyState({
  title = 'Chưa có giao diện được xuất bản',
  description = 'Bộ sưu tập đang được cập nhật. Bạn có thể quay lại sau hoặc trao đổi nhu cầu cùng chúng tôi.',
  onReset,
}: {
  title?: string;
  description?: string;
  onReset?: () => void;
}) {
  return (
    <Stack
      role="status"
      alignItems="center"
      spacing={2}
      sx={{
        py: 8,
        px: 3,
        textAlign: 'center',
        border: 1,
        borderStyle: 'dashed',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
      }}
    >
      <SearchOffRounded sx={{ fontSize: 44, color: 'primary.main' }} />
      <Typography component="h2" variant="h6">
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 480 }}>
        {description}
      </Typography>
      {onReset ? (
        <Button onClick={onReset} variant="outlined">
          Xóa bộ lọc
        </Button>
      ) : (
        <Button component={Link} href="/lien-he" variant="outlined">
          Trao đổi nhu cầu
        </Button>
      )}
    </Stack>
  );
}

export function ThemeGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Box
      role="status"
      aria-label="Đang tải giao diện"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
        gap: 3,
      }}
    >
      {Array.from({ length: count }, (_, index) => (
        <Box
          key={index}
          sx={{
            overflow: 'hidden',
            borderRadius: 2,
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
          }}
        >
          <Skeleton variant="rectangular" height={210} />
          <Stack spacing={1} sx={{ p: 2.5 }}>
            <Skeleton width="35%" />
            <Skeleton width="75%" height={32} />
            <Skeleton />
            <Skeleton width="50%" height={36} />
          </Stack>
        </Box>
      ))}
    </Box>
  );
}
