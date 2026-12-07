'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Box,
  Breadcrumbs,
  Container,
  LinearProgress,
  Link as MuiLink,
  Pagination,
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
import { plainText } from '../shop-utils';
import { CatalogFilters, priceRanges, sortOptions, type PriceRange } from './catalog-filters';
import { ThemeCard } from './theme-card';

export function CatalogSkeleton() {
  return (
    <Container maxWidth="lg" sx={{ py: 7 }}>
      <Skeleton width="50%" height={64} />
      <Skeleton height={180} sx={{ my: 3 }} />
      <ThemeGridSkeleton />
    </Container>
  );
}
export function CatalogContent({ categorySlug }: { categorySlug?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const categories = usePublicCategories();
  const selectedSlug = categorySlug || params.get('category') || '';
  const category = categories.data?.find((item) => item.slug === selectedSlug);
  const search = (params.get('search') ?? '').slice(0, 100);
  const rawPrice = params.get('price') ?? 'all';
  const price: PriceRange = Object.hasOwn(priceRanges, rawPrice) ? (rawPrice as PriceRange) : 'all';
  const sort = sortOptions.find((option) => option.value === params.get('sort'))?.value ?? 'newest';
  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const themes = usePublicThemes(
    {
      search: search || undefined,
      categoryId: category?._id,
      ...priceRanges[price],
      sort,
      page,
      limit: 9,
    },
    !selectedSlug || Boolean(category),
  );
  const hasFilters = Boolean(
    search || (!categorySlug && selectedSlug) || price !== 'all' || sort !== 'newest' || page !== 1,
  );
  function update(values: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false });
  }
  const reset = () => router.replace(pathname, { scroll: false });
  return (
    <Container component="section" maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
      <Breadcrumbs aria-label="Đường dẫn" sx={{ mb: 3 }}>
        <MuiLink component={Link} href="/" color="inherit" underline="hover" variant="body2">
          Trang chủ
        </MuiLink>
        {categorySlug && (
          <MuiLink
            component={Link}
            href="/kho-giao-dien"
            color="inherit"
            underline="hover"
            variant="body2"
          >
            Kho giao diện
          </MuiLink>
        )}
        <Typography color="text.primary" variant="body2">
          {categorySlug ? category?.name || 'Danh mục' : 'Kho giao diện'}
        </Typography>
      </Breadcrumbs>
      <Typography variant="overline" color="primary.main" fontWeight={700}>
        CHỌN MỘT KHỞI ĐẦU PHÙ HỢP
      </Typography>
      <Typography component="h1" variant="h3" sx={{ mt: 1, fontSize: { xs: 32, md: 42 } }}>
        {categorySlug ? category?.name || 'Giao diện theo danh mục' : 'Kho giao diện'}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5, mb: 4, maxWidth: 680, lineHeight: 1.8 }}>
        {plainText(categorySlug ? category?.description : '') ||
          'Từ ý tưởng đến website của riêng bạn. Lọc theo lĩnh vực, tìm mẫu yêu thích và trải nghiệm trước khi lựa chọn.'}
      </Typography>
      <CatalogFilters
        search={search}
        category={selectedSlug}
        price={price}
        sort={sort}
        categories={categories.data ?? []}
        categoriesDisabled={categories.isPending || categories.isError}
        lockedCategory={categorySlug ? category?.name || categorySlug : undefined}
        hasFilters={hasFilters}
        onSearch={(value) => update({ search: value, page: null })}
        onChange={(key, value) =>
          update({ [key]: value === 'all' || value === 'newest' ? null : value, page: null })
        }
        onReset={reset}
      />
      {categories.isError && (
        <Box sx={{ mt: 3 }}>
          <QueryError
            title="Chưa thể tải danh mục"
            error={categories.error}
            onRetry={() => void categories.refetch()}
          />
        </Box>
      )}
      <Box
        sx={{ mt: 4 }}
        aria-busy={themes.isFetching || (Boolean(selectedSlug) && categories.isPending)}
      >
        {selectedSlug && categories.isPending ? (
          <ThemeGridSkeleton />
        ) : selectedSlug && categories.isError ? null : selectedSlug && !category ? (
          <EmptyState
            title="Không tìm thấy danh mục"
            description="Danh mục này chưa có hoặc đã được gỡ. Bạn có thể quay lại kho để khám phá các giao diện khác."
            onReset={categorySlug ? () => router.push('/kho-giao-dien') : reset}
          />
        ) : themes.isPending ? (
          <ThemeGridSkeleton />
        ) : themes.isError ? (
          <QueryError
            error={themes.error}
            title="Chưa thể tải giao diện"
            onRetry={() => void themes.refetch()}
          />
        ) : (
          themes.data && (
            <>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2.5 }}
              >
                <Typography variant="body2" color="text.secondary" role="status">
                  {themes.data.pagination.total} giao diện{search ? ` cho “${search}”` : ''}
                </Typography>
                {themes.data.items.length > 0 && (
                  <Typography variant="caption" color="text.secondary">
                    Trang {page}
                  </Typography>
                )}
              </Stack>
              {themes.isFetching && (
                <LinearProgress aria-label="Đang cập nhật kết quả" sx={{ mb: 2 }} />
              )}
              {themes.data.items.length === 0 ? (
                <EmptyState
                  title={
                    hasFilters || categorySlug ? 'Không tìm thấy giao diện phù hợp' : undefined
                  }
                  description={
                    hasFilters
                      ? 'Hãy thử từ khóa khác hoặc thay đổi bộ lọc để khám phá thêm giao diện.'
                      : undefined
                  }
                  onReset={hasFilters ? reset : undefined}
                />
              ) : (
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
                    gap: 3,
                    opacity: themes.isPlaceholderData ? 0.6 : 1,
                  }}
                >
                  {themes.data.items.map((theme) => (
                    <ThemeCard
                      key={theme._id}
                      theme={theme}
                      categories={categories.data ?? []}
                    />
                  ))}
                </Box>
              )}
              {themes.data.pagination.totalPages > 1 && (
                <Stack alignItems="center" sx={{ mt: 5 }}>
                  <Pagination
                    aria-label="Phân trang giao diện"
                    count={themes.data.pagination.totalPages}
                    page={page}
                    color="primary"
                    disabled={themes.isPlaceholderData}
                    onChange={(_, value) => update({ page: value === 1 ? null : String(value) })}
                  />
                </Stack>
              )}
            </>
          )
        )}
      </Box>
    </Container>
  );
}
