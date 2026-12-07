'use client';

import Link from 'next/link';
import ArrowOutwardRounded from '@mui/icons-material/ArrowOutwardRounded';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Link as MuiLink,
  Stack,
  Typography,
} from '@mui/material';
import type { PublicCategory, PublicTheme } from '../../infrastructure/public-api';
import { formatPrice, mediaUrl, plainText, themeCategories, themePrice } from '../shop-utils';
import { ThemeImage } from './theme-image';

export function ThemeCard({
  theme,
  categories = [],
}: {
  theme: PublicTheme;
  categories?: PublicCategory[];
}) {
  const { price, onSale, currency } = themePrice(theme);
  const categoryNames = themeCategories(theme, categories)
    .map((category) => category.name)
    .join(' · ');
  const detailUrl = `/kho-giao-dien/${encodeURIComponent(theme.slug)}`;
  return (
    <Card
      component="article"
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        borderRadius: 2,
        transition: 'box-shadow 180ms, transform 180ms',
        '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 12px 30px #172a3210' },
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
          '&:hover': { transform: 'none' },
        },
      }}
    >
      <Box
        component={Link}
        href={detailUrl}
        aria-label={`Chi tiết ${theme.name}`}
        sx={{
          position: 'relative',
          display: 'block',
          textDecoration: 'none',
          height: 224,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <ThemeImage src={mediaUrl(theme.thumbnail)} alt={`Giao diện ${theme.name}`} />
        {theme.isFeatured && (
          <Chip
            label="Nổi bật"
            size="small"
            color="primary"
            sx={{ position: 'absolute', left: 16, top: 16 }}
          />
        )}
      </Box>
      <CardContent sx={{ p: 2.5, flex: 1 }}>
        <Typography
          variant="overline"
          color="primary.main"
          sx={{ letterSpacing: 0.8, fontSize: 11 }}
        >
          {categoryNames || 'Giao diện website'}
        </Typography>
        <Typography component="h3" variant="h6" sx={{ mt: 0.5, lineHeight: 1.4 }}>
          <MuiLink component={Link} href={detailUrl} color="text.primary" underline="hover">
            {theme.name}
          </MuiLink>
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mt: 1,
            lineHeight: 1.7,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {plainText(theme.shortDescription) ||
            'Khám phá chi tiết và trải nghiệm bản demo của giao diện.'}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="baseline" flexWrap="wrap" sx={{ mt: 2 }}>
          <Typography fontWeight={750} color="primary.dark">
            {formatPrice(price, currency)}
          </Typography>
          {onSale && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ textDecoration: 'line-through' }}
            >
              {formatPrice(theme.price, currency)}
            </Typography>
          )}
        </Stack>
      </CardContent>
      <CardActions sx={{ px: 2.5, pb: 2.5, pt: 0, gap: 1 }}>
        <Button
          component={Link}
          href={`/xem-truoc/${encodeURIComponent(theme.slug)}`}
          startIcon={<VisibilityOutlined />}
          variant="outlined"
          size="small"
          sx={{ flex: 1 }}
          aria-label={`Xem trước ${theme.name}`}
        >
          Xem trước
        </Button>
        <Button
          component={Link}
          href={detailUrl}
          endIcon={<ArrowOutwardRounded />}
          size="small"
          aria-label={`Chi tiết ${theme.name}`}
        >
          Chi tiết
        </Button>
      </CardActions>
    </Card>
  );
}
