'use client';

import Link from 'next/link';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import { Box, Button, Container, Skeleton, Stack, Typography } from '@mui/material';
import { ApiError } from '@/shared/infrastructure/http/api-client';
import { usePublicTheme } from '@/features/storefront/application/use-public-api';
import { QueryError } from '@/features/storefront/presentation/components/query-state';
import { IframePreview } from './iframe-preview';

export function PreviewContent({ slug }: { slug: string }) {
  const query = usePublicTheme(slug);
  const detailUrl = `/kho-giao-dien/${encodeURIComponent(slug)}`;
  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: '#e7eeeb' }}>
      <Stack
        component="section"
        aria-label="Thanh điều khiển xem trước"
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={1.5}
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Button component={Link} href={detailUrl} startIcon={<ArrowBackRounded />} size="small">
          Chi tiết giao diện
        </Button>
        <Box sx={{ flex: 1 }}>
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4 }}>
            BẢN XEM TRƯỚC
          </Typography>
          <Typography component="h1" variant="subtitle1" fontWeight={700}>
            {query.data?.name || 'Trải nghiệm giao diện'}
          </Typography>
        </Box>
        <Button component={Link} href={detailUrl} variant="contained" size="small">
          Quan tâm giao diện này
        </Button>
      </Stack>
      <Box sx={{ p: { xs: 1, sm: 3 } }}>
        {query.isPending ? (
          <Skeleton variant="rounded" height="70vh" aria-label="Đang tải bản xem trước" />
        ) : query.isError ? (
          <Container maxWidth="md" sx={{ py: 6 }}>
            {query.error instanceof ApiError && query.error.status === 404 ? (
              <Stack spacing={2} alignItems="center">
                <Typography component="h2" variant="h5">
                  Không tìm thấy bản demo
                </Typography>
                <Typography color="text.secondary">
                  Giao diện này chưa có hoặc đã được gỡ.
                </Typography>
                <Button component={Link} href="/kho-giao-dien" variant="outlined">
                  Khám phá kho giao diện
                </Button>
              </Stack>
            ) : (
              <QueryError
                title="Chưa thể tải bản xem trước"
                error={query.error}
                onRetry={() => void query.refetch()}
              />
            )}
          </Container>
        ) : (
          <IframePreview demoUrl={query.data.demoUrl} name={query.data.name} />
        )}
      </Box>
    </Box>
  );
}
