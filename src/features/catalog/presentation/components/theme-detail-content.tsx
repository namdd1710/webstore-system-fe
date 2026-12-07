'use client';

import Link from 'next/link';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined';
import {
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link as MuiLink,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { ApiError } from '@/shared/infrastructure/http/api-client';
import {
  usePublicCategories,
  usePublicTheme,
  useRelatedThemes,
} from '@/features/storefront/application/use-public-api';
import {
  EmptyState,
  QueryError,
  ThemeGridSkeleton,
} from '@/features/storefront/presentation/components/query-state';
import { OrderForm } from '@/features/storefront/presentation/components/order-form';
import { IframePreview } from '@/features/preview/presentation/components/iframe-preview';
import type { PublicCategory, PublicTheme } from '../../infrastructure/public-api';
import { formatPrice, mediaUrl, plainText, themeCategories, themePrice } from '../shop-utils';
import { ThemeCard } from './theme-card';
import { ThemeImage } from './theme-image';

function ThemeGallery({ theme }: { theme: PublicTheme }) {
  const images = Array.from(
    new Set(
      [mediaUrl(theme.thumbnail), ...theme.gallery.map(mediaUrl)].filter((url): url is string =>
        Boolean(url),
      ),
    ),
  );
  const [active, setActive] = useState(0);
  return (
    <Box>
      <Box
        sx={{
          height: { xs: 240, sm: 420 },
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <ThemeImage src={images[active]} alt={`${theme.name} — ảnh ${active + 1}`} priority />
      </Box>
      {images.length > 1 && (
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ mt: 2, overflowX: 'auto', pb: 1 }}
          aria-label="Bộ sưu tập ảnh"
        >
          {images.map((src, index) => (
            <Box
              key={src}
              component="button"
              type="button"
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
              sx={{
                width: 100,
                height: 72,
                flexShrink: 0,
                p: 0,
                border: 2,
                borderColor: active === index ? 'primary.main' : 'divider',
                borderRadius: 1,
                overflow: 'hidden',
                cursor: 'pointer',
              }}
            >
              <ThemeImage src={src} alt={`${theme.name} — ảnh thu nhỏ ${index + 1}`} />
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
function RelatedThemes({
  slug,
  categories,
}: {
  slug: string;
  categories: PublicCategory[];
}) {
  const related = useRelatedThemes(slug);
  return (
    <Box component="section" sx={{ mt: 7 }}>
      <Typography component="h2" variant="h5" sx={{ mb: 3 }}>
        Có thể bạn cũng thích
      </Typography>
      {related.isPending ? (
        <ThemeGridSkeleton count={3} />
      ) : related.isError ? (
        <QueryError
          title="Chưa thể tải giao diện liên quan"
          error={related.error}
          onRetry={() => void related.refetch()}
        />
      ) : related.data.filter((theme) => theme.slug !== slug).length === 0 ? (
        <Typography color="text.secondary">
          Giao diện cùng lĩnh vực đang được cập nhật.{' '}
          <MuiLink component={Link} href="/kho-giao-dien">
            Khám phá toàn bộ kho
          </MuiLink>
        </Typography>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {related.data
            .filter((theme) => theme.slug !== slug)
            .slice(0, 3)
            .map((theme) => (
              <ThemeCard key={theme._id} theme={theme} categories={categories} />
            ))}
        </Box>
      )}
    </Box>
  );
}
export function ThemeDetailContent({ slug }: { slug: string }) {
  const query = usePublicTheme(slug);
  const categories = usePublicCategories();
  const [orderOpen, setOrderOpen] = useState(false);
  if (query.isPending)
    return (
      <Container maxWidth="lg" sx={{ py: 7 }}>
        <Skeleton width={200} />
        <Skeleton height={80} width="65%" />
        <Skeleton variant="rounded" height={420} sx={{ my: 3 }} />
        <ThemeGridSkeleton count={3} />
      </Container>
    );
  if (query.isError)
    return (
      <Container maxWidth="lg" sx={{ py: 7 }}>
        <Button
          component={Link}
          href="/kho-giao-dien"
          startIcon={<ArrowBackRounded />}
          sx={{ mb: 3 }}
        >
          Về kho giao diện
        </Button>
        {query.error instanceof ApiError && query.error.status === 404 ? (
          <EmptyState
            title="Không tìm thấy giao diện"
            description="Giao diện này chưa được xuất bản hoặc đã được gỡ. Hãy khám phá các mẫu khác trong kho."
          />
        ) : (
          <QueryError
            title="Chưa thể tải chi tiết giao diện"
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        )}
      </Container>
    );
  const theme = query.data;
  const { price, onSale, currency } = themePrice(theme);
  return (
    <Container component="section" maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
      <Breadcrumbs aria-label="Đường dẫn" sx={{ mb: 4 }}>
        <MuiLink component={Link} href="/" underline="hover" color="inherit" variant="body2">
          Trang chủ
        </MuiLink>
        <MuiLink
          component={Link}
          href="/kho-giao-dien"
          underline="hover"
          color="inherit"
          variant="body2"
        >
          Kho giao diện
        </MuiLink>
        <Typography variant="body2">{theme.name}</Typography>
      </Breadcrumbs>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.35fr 1fr' },
          gap: { xs: 3, md: 5 },
          alignItems: 'start',
        }}
      >
        <ThemeGallery key={theme._id} theme={theme} />
        <Paper variant="outlined" sx={{ p: { xs: 3, md: 4 } }}>
          <Stack direction="row" gap={1} flexWrap="wrap">
            {theme.isFeatured && <Chip size="small" color="primary" label="Giao diện nổi bật" />}
            {themeCategories(theme, categories.data ?? []).map((category) => (
              <Chip
                key={category._id}
                component={Link}
                href={`/danh-muc/${encodeURIComponent(category.slug)}`}
                clickable
                size="small"
                label={category.name}
                variant="outlined"
              />
            ))}
          </Stack>
          {categories.isError && (
            <Box sx={{ mt: 2 }}>
              <QueryError
                title="Chưa thể tải danh mục"
                error={categories.error}
                onRetry={() => void categories.refetch()}
              />
            </Box>
          )}
          <Typography
            component="h1"
            variant="h3"
            sx={{ mt: 2, fontSize: { xs: 30, md: 36 }, lineHeight: 1.25 }}
          >
            {theme.name}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 2, lineHeight: 1.85 }}>
            {plainText(theme.shortDescription) ||
              'Khám phá giao diện và trao đổi cùng chúng tôi về nhu cầu triển khai của bạn.'}
          </Typography>
          <Divider sx={{ my: 3 }} />
          <Typography variant="caption" color="text.secondary">
            Giá tham khảo
          </Typography>
          <Stack direction="row" spacing={1.5} alignItems="baseline" flexWrap="wrap">
            <Typography
              variant="h4"
              fontWeight={750}
              color="primary.dark"
              sx={{ mt: 1, fontSize: 28 }}
            >
              {formatPrice(price, currency)}
            </Typography>
            {onSale && (
              <Typography color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                {formatPrice(theme.price, currency)}
              </Typography>
            )}
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Báo giá cuối cùng được xác nhận theo phạm vi triển khai.
          </Typography>
          <Stack spacing={1.5} sx={{ mt: 3 }}>
            <Button
              variant="contained"
              startIcon={<ShoppingBagOutlined />}
              onClick={() => setOrderOpen(true)}
            >
              Đặt mua giao diện
            </Button>
            <Button
              component={Link}
              href={`/xem-truoc/${encodeURIComponent(theme.slug)}`}
              variant="outlined"
              endIcon={<OpenInNewRounded />}
            >
              Xem trước toàn màn hình
            </Button>
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            Gửi yêu cầu tư vấn · Không cần đăng nhập
          </Typography>
          {theme.currentVersion && (
            <Typography variant="body2" sx={{ mt: 3 }} color="text.secondary">
              Phiên bản: {theme.currentVersion}
            </Typography>
          )}
          {theme.techStack.length > 0 && (
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 2 }}>
              {theme.techStack.map((tech) => (
                <Chip key={tech} label={tech} size="small" sx={{ bgcolor: 'background.default' }} />
              ))}
            </Stack>
          )}
        </Paper>
      </Box>
      <Paper component="section" variant="outlined" sx={{ p: { xs: 3, md: 4 }, mt: 5 }}>
        <Typography component="h2" variant="h5">
          Về giao diện này
        </Typography>
        <Typography
          sx={{ mt: 2, whiteSpace: 'pre-line', lineHeight: 1.9, color: 'text.secondary' }}
        >
          {plainText(theme.description) ||
            plainText(theme.shortDescription) ||
            'Mô tả chi tiết đang được cập nhật. Bạn có thể gửi yêu cầu để được tư vấn thêm về giao diện.'}
        </Typography>
      </Paper>
      <Box component="section" sx={{ mt: 5 }}>
        <Typography component="h2" variant="h5" sx={{ mb: 3 }}>
          Trải nghiệm giao diện
        </Typography>
        <IframePreview demoUrl={theme.demoUrl} name={theme.name} />
      </Box>
      <RelatedThemes slug={slug} categories={categories.data ?? []} />
      <Dialog
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        fullWidth
        maxWidth="sm"
        aria-labelledby="order-dialog-title"
      >
        <DialogTitle id="order-dialog-title" sx={{ pr: 7 }}>
          Yêu cầu đặt mua
          <IconButton
            aria-label="Đóng biểu mẫu"
            onClick={() => setOrderOpen(false)}
            sx={{ position: 'absolute', top: 12, right: 12 }}
          >
            <CloseRounded />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <OrderForm theme={theme} />
        </DialogContent>
      </Dialog>
    </Container>
  );
}
