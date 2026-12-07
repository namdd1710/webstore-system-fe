'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import MenuRounded from '@mui/icons-material/MenuRounded';
import WidgetsRounded from '@mui/icons-material/WidgetsRounded';
import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  Link as MuiLink,
  Skeleton,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import { usePublicSettings } from '../../application/use-public-api';

const nav = [
  { label: 'Trang chủ', href: '/' },
  { label: 'Kho giao diện', href: '/kho-giao-dien' },
  { label: 'Liên hệ', href: '/lien-he' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data } = usePublicSettings();
  return (
    <AppBar
      component="header"
      position="static"
      color="inherit"
      elevation={0}
      sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
    >
      <MuiLink
        href="#noi-dung"
        sx={{
          position: 'absolute',
          left: -9999,
          '&:focus': { left: 16, top: 8, zIndex: 1500, p: 1, bgcolor: 'background.paper' },
        }}
      >
        Đến nội dung chính
      </MuiLink>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 72, md: 84 }, gap: 3 }}>
          <MuiLink
            component={Link}
            href="/"
            underline="none"
            color="text.primary"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.2,
              mr: 'auto',
              fontWeight: 800,
              fontSize: { xs: 17, sm: 20 },
            }}
          >
            <Box
              sx={{
                display: 'grid',
                placeItems: 'center',
                width: 36,
                height: 36,
                bgcolor: 'primary.main',
                color: 'white',
                borderRadius: 1.5,
              }}
            >
              <WidgetsRounded fontSize="small" />
            </Box>
            {data?.siteName || 'Kho Giao Diện'}
          </MuiLink>
          <Stack
            component="nav"
            aria-label="Điều hướng chính"
            direction="row"
            spacing={3}
            sx={{ display: { xs: 'none', md: 'flex' } }}
          >
            {nav.map(({ label, href }) => {
              const active =
                href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(href) ||
                    (href === '/kho-giao-dien' && pathname.startsWith('/danh-muc'));
              return (
                <MuiLink
                  key={href}
                  component={Link}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  color={active ? 'primary.main' : 'text.secondary'}
                  underline="hover"
                  sx={{ fontSize: 14, fontWeight: active ? 700 : 500 }}
                >
                  {label}
                </MuiLink>
              );
            })}
          </Stack>
          <Button
            component={Link}
            href="/lien-he"
            variant="contained"
            size="small"
            endIcon={<ArrowForwardRounded />}
            sx={{ display: { xs: 'none', sm: 'inline-flex' }, ml: 1 }}
          >
            Tư vấn website
          </Button>
          <IconButton
            aria-label="Mở menu"
            onClick={() => setOpen(true)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuRounded />
          </IconButton>
        </Toolbar>
      </Container>
      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 280, p: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography fontWeight={700}>Điều hướng</Typography>
            <IconButton aria-label="Đóng menu" onClick={() => setOpen(false)}>
              <CloseRounded />
            </IconButton>
          </Stack>
          <Stack component="nav" aria-label="Điều hướng di động" spacing={1} sx={{ mt: 3 }}>
            {nav.map(({ label, href }) => (
              <Button
                key={href}
                component={Link}
                href={href}
                onClick={() => setOpen(false)}
                sx={{ justifyContent: 'flex-start' }}
              >
                {label}
              </Button>
            ))}
          </Stack>
        </Box>
      </Drawer>
    </AppBar>
  );
}

export function SiteFooter() {
  const { data, isPending } = usePublicSettings();
  return (
    <Box component="footer" sx={{ mt: 10, bgcolor: '#123b39', color: 'white' }}>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1.4fr' }, gap: 4 }}
        >
          <Box>
            <Typography component="p" variant="h6" fontWeight={750}>
              {data?.siteName || 'Kho Giao Diện'}
            </Typography>
            <Typography
              variant="body2"
              sx={{ mt: 1.5, color: '#c0d3cf', lineHeight: 1.8, maxWidth: 340 }}
            >
              {data?.siteDescription ||
                'Một khởi đầu chỉn chu cho website của bạn. Chọn giao diện, trải nghiệm demo và cùng chúng tôi hiện thực hóa ý tưởng.'}
            </Typography>
          </Box>
          <Stack
            component="nav"
            aria-label="Liên kết cuối trang"
            alignItems="flex-start"
            spacing={1.5}
          >
            <Typography fontWeight={700}>Khám phá</Typography>
            {nav.map(({ href, label }) => (
              <MuiLink
                component={Link}
                href={href}
                key={href}
                color="#c0d3cf"
                variant="body2"
                underline="hover"
              >
                {label}
              </MuiLink>
            ))}
          </Stack>
          <Stack spacing={1.5} alignItems="flex-start">
            <Typography fontWeight={700}>Kết nối với chúng tôi</Typography>
            {isPending ? (
              <Skeleton width={180} sx={{ bgcolor: '#ffffff25' }} />
            ) : (
              <>
                {data?.hotline && (
                  <MuiLink
                    href={`tel:${data.hotline.replace(/[^+\d]/g, '')}`}
                    color="#c0d3cf"
                    variant="body2"
                    underline="hover"
                  >
                    {data.hotline}
                  </MuiLink>
                )}
                {data?.email && (
                  <MuiLink
                    href={`mailto:${data.email}`}
                    color="#c0d3cf"
                    variant="body2"
                    underline="hover"
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {data.email}
                  </MuiLink>
                )}
                {!data?.hotline && !data?.email && (
                  <MuiLink
                    component={Link}
                    href="/lien-he"
                    color="#c0d3cf"
                    variant="body2"
                    underline="hover"
                  >
                    Gửi yêu cầu tư vấn
                  </MuiLink>
                )}
                {data?.address && (
                  <Typography variant="body2" color="#c0d3cf">
                    {data.address}
                  </Typography>
                )}
              </>
            )}
          </Stack>
        </Box>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mt: 5,
            pt: 3,
            borderTop: '1px solid #ffffff22',
            color: '#b0c8c3',
          }}
        >
          {data?.siteName || 'Kho Giao Diện'} · Tư vấn và triển khai website
        </Typography>
      </Container>
    </Box>
  );
}
