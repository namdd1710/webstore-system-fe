'use client';

import SearchRounded from '@mui/icons-material/SearchRounded';
import TuneRounded from '@mui/icons-material/TuneRounded';
import { Box, Button, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import type { PublicCategory, ThemeSort } from '../../infrastructure/public-api';

export const priceRanges = {
  all: {},
  free: { minPrice: 0, maxPrice: 0 },
  under2m: { minPrice: 1, maxPrice: 1_999_999 },
  '2m-5m': { minPrice: 2_000_000, maxPrice: 5_000_000 },
  above5m: { minPrice: 5_000_001 },
};
export type PriceRange = keyof typeof priceRanges;
export const sortOptions: { value: ThemeSort; label: string }[] = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'popular', label: 'Được quan tâm' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
];

interface Props {
  search: string;
  category: string;
  price: PriceRange;
  sort: ThemeSort;
  categories: PublicCategory[];
  categoriesDisabled: boolean;
  lockedCategory?: string;
  onSearch: (search: string) => void;
  onChange: (key: string, value: string) => void;
  onReset: () => void;
  hasFilters: boolean;
}
export function CatalogFilters({
  search,
  category,
  price,
  sort,
  categories,
  categoriesDisabled,
  lockedCategory,
  onSearch,
  onChange,
  onReset,
  hasFilters,
}: Props) {
  return (
    <Box
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 2,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Stack
        component="form"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          onSearch(String(form.get('search') ?? '').trim());
        }}
      >
        <TextField
          key={search}
          name="search"
          label="Tìm giao diện"
          placeholder="Tên giao diện, từ khóa..."
          defaultValue={search}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded />
                </InputAdornment>
              ),
            },
            htmlInput: { maxLength: 200 },
          }}
        />
        <Button type="submit" variant="contained" sx={{ minWidth: 120 }}>
          Tìm kiếm
        </Button>
      </Stack>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: lockedCategory ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
          },
          gap: 2,
          mt: 2.5,
        }}
      >
        {!lockedCategory && (
          <TextField
            select
            label="Danh mục"
            value={category}
            disabled={categoriesDisabled}
            onChange={(event) => onChange('category', event.target.value)}
          >
            <MenuItem value="">Tất cả danh mục</MenuItem>
            {category && !categories.some((item) => item.slug === category) && (
              <MenuItem value={category}>{category}</MenuItem>
            )}
            {categories.map((item) => (
              <MenuItem key={item._id} value={item.slug}>
                {item.name}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          select
          label="Khoảng giá"
          value={price}
          onChange={(event) => onChange('price', event.target.value)}
        >
          <MenuItem value="all">Tất cả mức giá</MenuItem>
          <MenuItem value="free">Miễn phí</MenuItem>
          <MenuItem value="under2m">Dưới 2 triệu</MenuItem>
          <MenuItem value="2m-5m">Từ 2 đến 5 triệu</MenuItem>
          <MenuItem value="above5m">Trên 5 triệu</MenuItem>
        </TextField>
        <TextField
          select
          label="Sắp xếp"
          value={sort}
          onChange={(event) => onChange('sort', event.target.value)}
        >
          {sortOptions.map(({ value, label }) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
        sx={{ mt: 2 }}
      >
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
        >
          <TuneRounded sx={{ fontSize: 16 }} />
          {lockedCategory ? `Đang xem: ${lockedCategory}` : 'Chọn giao diện theo nhu cầu của bạn'}
        </Typography>
        {hasFilters && (
          <Button size="small" onClick={onReset} sx={{ minHeight: 32, whiteSpace: 'nowrap' }}>
            Xóa bộ lọc
          </Button>
        )}
      </Stack>
    </Box>
  );
}
