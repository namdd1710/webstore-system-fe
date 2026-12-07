'use client';

import Link from 'next/link';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import ArrowOutwardRounded from '@mui/icons-material/ArrowOutwardRounded';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import {
  Box,
  Button,
  CardActionArea,
  Container,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import {
  usePublicCategories,
  usePublicThemes,
} from '@/features/storefront/application/use-public-api';
import {
  EmptyState,
  QueryError,
  ThemeGridSkeleton,
} from '@/features/storefront/presentation/components/query-state';
import { ThemeCard } from '@/features/catalog/presentation/components/theme-card';

function BrowserIllustration() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', py: 5, pl: { xs: 0, md: 2 } }}>
      <Box
        sx={{
          position: 'absolute',
          inset: '0 0 0 10%',
          bgcolor: '#dfebe3',
          borderRadius: '50% 45% 40% 30%',
        }}
      />
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          border: '1px solid #b7d0c4',
          overflow: 'hidden',
          borderRadius: 2,
          transform: 'rotate(-3deg)',
          boxShadow: '0 20px 60px #193f3420',
        }}
      >
        <Stack
          direction="row"
          spacing={0.7}
          sx={{ p: 1.5, bgcolor: '#f8faf8', borderBottom: 1, borderColor: 'divider' }}
        >
          {['#d99588', '#ddbf80', '#8db8a1'].map((color) => (
            <Box key={color} sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: color }} />
          ))}
          <Box sx={{ width: '50%', height: 8, bgcolor: '#e5eae5', mx: 'auto', borderRadius: 1 }} />
        </Stack>
        <Box sx={{ p: { xs: 3, sm: 4 }, bgcolor: '#faf8ef' }}>
          <Stack direction="row" justifyContent="space-between">
            <Typography sx={{ fontFamily: 'Georgia, serif', fontWeight: 700, color: '#254f41' }}>
              your brand.
            </Typography>
            <Box sx={{ width: 75, height: 7, mt: 1, bgcolor: '#d8dfcf', borderRadius: 1 }} />
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 2, my: 3 }}>
            <Box>
              <Typography
                sx={{
                  fontFamily: 'Georgia, serif',
                  fontSize: { xs: 26, sm: 36 },
                  color: '#254f41',
                  lineHeight: 1.12,
                }}
              >
                Không gian cho
                <br />ý tưởng mới.
              </Typography>
              <Box sx={{ height: 6, width: '85%', bgcolor: '#d8dfcf', mt: 2, borderRadius: 1 }} />
              <Box sx={{ height: 6, width: '65%', bgcolor: '#d8dfcf', mt: 1, borderRadius: 1 }} />
              <Box sx={{ width: 76, height: 24, bgcolor: '#2b594a', mt: 2.5, borderRadius: 0.5 }} />
            </Box>
            <Box
              sx={{
                bgcolor: '#dce2c8',
                borderRadius: '70px 70px 4px 4px',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  width: '58%',
                  height: '75%',
                  bgcolor: '#b1bea0',
                  borderRadius: '80px 80px 0 0',
                  transform: 'rotate(18deg) translateY(15px)',
                }}
              />
            </Box>
          </Box>
          <Stack direction="row" spacing={1.5}>
            {['#d8decc', '#e9d6c3', '#d0ded8'].map((color) => (
              <Box key={color} sx={{ flex: 1, height: 48, bgcolor: color, borderRadius: 0.75 }} />
            ))}
          </Stack>
        </Box>
      </Paper>
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          ml: 'auto',
          mt: -3,
          px: 2,
          py: 1.5,
          width: 'fit-content',
          border: 1,
          borderColor: 'divider',
          display: 'flex',
          gap: 1,
          alignItems: 'center',
          boxShadow: '0 8px 30px #173b3a10',
        }}
      >
        <CheckCircleOutlineRounded color="primary" />
        <Typography variant="body2" fontWeight={600}>
          Ý tưởng của bạn. Diện mạo riêng.
        </Typography>
      </Paper>
    </Box>
  );
}

export default function HomePage() {
  const featured = usePublicThemes({ isFeatured: true, limit: 3, page: 1, sort: 'newest' });
  const categories = usePublicCategories();
  return (
    <>
      <Box component="section" sx={{ bgcolor: '#eff4ec', borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1.2fr 1fr' },
              gap: { xs: 3, md: 7 },
              alignItems: 'center',
            }}
          >
            <Box>
              <Typography
                variant="overline"
                color="primary.main"
                fontWeight={700}
                sx={{ letterSpacing: 1.5 }}
              >
                THƯ VIỆN WEBSITE CHỌN LỌC
              </Typography>
              <Typography
                component="h1"
                variant="h1"
                sx={{
                  mt: 2,
                  fontSize: { xs: 38, sm: 48, lg: 58 },
                  lineHeight: 1.16,
                  maxWidth: 620,
                }}
              >
                Tìm giao diện phù hợp cho{' '}
                <Box component="span" sx={{ color: 'primary.main' }}>
                  ý tưởng tiếp theo.
                </Box>
              </Typography>
              <Typography
                color="text.secondary"
                sx={{ mt: 2.5, fontSize: 17, lineHeight: 1.85, maxWidth: 500 }}
              >
                Khám phá mẫu website, trải nghiệm bản xem trước và cùng chúng tôi tạo nên website
                mang dấu ấn của bạn.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3.5 }}>
                <Button
                  component={Link}
                  href="/kho-giao-dien"
                  variant="contained"
                  endIcon={<ArrowForwardRounded />}
                >
                  Khám phá giao diện
                </Button>
                <Button component={Link} href="/lien-he" variant="outlined" color="primary">
                  Trao đổi nhu cầu
                </Button>
              </Stack>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ mt: 2.5, display: 'block' }}
              >
                Xem demo tự do · Tư vấn theo nhu cầu · Không cần tài khoản
              </Typography>
            </Box>
            <BrowserIllustration />
          </Box>
        </Container>
      </Box>
      <Container maxWidth="lg">
        <Box component="section" sx={{ pt: { xs: 6, md: 8 } }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="overline" color="primary.main" fontWeight={700}>
              TÌM CẢM HỨNG
            </Typography>
            <Typography component="h2" variant="h4" sx={{ mt: 0.5, fontSize: { xs: 26, md: 32 } }}>
              Khám phá theo lĩnh vực
            </Typography>
          </Box>
          {categories.isPending ? (
            <Stack direction="row" gap={2}>
              {[1, 2, 3].map((index) => (
                <Skeleton key={index} variant="rounded" height={86} sx={{ flex: 1 }} />
              ))}
            </Stack>
          ) : categories.isError ? (
            <QueryError
              title="Chưa thể tải danh mục"
              error={categories.error}
              onRetry={() => void categories.refetch()}
            />
          ) : categories.data.length === 0 ? (
            <Typography color="text.secondary">
              Các lĩnh vực đang được cập nhật. Bạn có thể khám phá toàn bộ kho giao diện.
            </Typography>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                gap: 2,
              }}
            >
              {categories.data.slice(0, 6).map((category, index) => (
                <Paper key={category._id} variant="outlined" sx={{ overflow: 'hidden' }}>
                  <CardActionArea
                    component={Link}
                    href={`/danh-muc/${encodeURIComponent(category.slug)}`}
                    sx={{ p: 2.5, display: 'flex', gap: 2, justifyContent: 'space-between' }}
                  >
                    <Box
                      sx={{
                        bgcolor: 'primary.light',
                        color: 'primary.dark',
                        p: 1,
                        borderRadius: 1,
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography fontWeight={700}>{category.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {category.themeCount != null
                          ? `${category.themeCount} giao diện`
                          : 'Khám phá bộ sưu tập'}
                      </Typography>
                    </Box>
                    <ArrowOutwardRounded fontSize="small" color="primary" />
                  </CardActionArea>
                </Paper>
              ))}
            </Box>
          )}
        </Box>
        <Box component="section" sx={{ pt: { xs: 6, md: 9 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'flex-end' }}
            justifyContent="space-between"
            gap={2}
            sx={{ mb: 3 }}
          >
            <Box>
              <Typography variant="overline" color="primary.main" fontWeight={700}>
                ĐƯỢC CHỌN LỌC CHO BẠN
              </Typography>
              <Typography
                component="h2"
                variant="h4"
                sx={{ mt: 0.5, fontSize: { xs: 26, md: 32 } }}
              >
                Giao diện nổi bật
              </Typography>
            </Box>
            <Button component={Link} href="/kho-giao-dien" endIcon={<ArrowForwardRounded />}>
              Xem tất cả giao diện
            </Button>
          </Stack>
          {featured.isPending ? (
            <ThemeGridSkeleton count={3} />
          ) : featured.isError ? (
            <QueryError
              error={featured.error}
              title="Chưa thể tải giao diện nổi bật"
              onRetry={() => void featured.refetch()}
            />
          ) : featured.data.items.length === 0 ? (
            <EmptyState />
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                gap: 3,
              }}
            >
              {featured.data.items.map((theme) => (
                <ThemeCard
                  key={theme._id}
                  theme={theme}
                  categories={categories.data ?? []}
                />
              ))}
            </Box>
          )}
        </Box>
        <Box
          component="section"
          sx={{
            mt: { xs: 6, md: 9 },
            p: { xs: 3, md: 5 },
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
          }}
        >
          <Typography component="h2" variant="h5">
            Từ lựa chọn đến website của bạn
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 4,
              mt: 3,
            }}
          >
            {[
              [
                '01',
                'Khám phá giao diện',
                'Tìm mẫu phù hợp với lĩnh vực, phong cách và ngân sách của bạn.',
              ],
              [
                '02',
                'Trải nghiệm thực tế',
                'Mở bản demo và xem cách giao diện hiển thị trên nhiều thiết bị.',
              ],
              [
                '03',
                'Trao đổi & triển khai',
                'Gửi yêu cầu để được tư vấn phạm vi, báo giá và kế hoạch thực hiện.',
              ],
            ].map(([step, title, text]) => (
              <Box key={step}>
                <Typography color="primary.main" variant="overline" fontWeight={750}>
                  BƯỚC {step}
                </Typography>
                <Typography component="h3" variant="subtitle1" fontWeight={700} sx={{ my: 1 }}>
                  {title}
                </Typography>
                <Typography variant="body2" color="text.secondary" lineHeight={1.8}>
                  {text}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
        <Stack
          component="section"
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'flex-start', md: 'center' }}
          justifyContent="space-between"
          gap={3}
          sx={{ mt: 6, p: { xs: 3, md: 5 }, bgcolor: 'primary.light', borderRadius: 2 }}
        >
          <Box>
            <Typography component="h2" variant="h5">
              Bạn chưa biết bắt đầu từ đâu?
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Kể cho chúng tôi về dự án. Cùng tìm một hướng đi phù hợp.
            </Typography>
          </Box>
          <Button
            component={Link}
            href="/lien-he"
            variant="contained"
            endIcon={<ArrowForwardRounded />}
            sx={{ flexShrink: 0 }}
          >
            Nhận tư vấn
          </Button>
        </Stack>
      </Container>
    </>
  );
}
