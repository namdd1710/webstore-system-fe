'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import MenuIcon from '@mui/icons-material/Menu';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import { clearAccessToken, getAccessToken } from '../../application/auth';
import { authErrorMessage, authRequest } from '../../infrastructure/auth-api';
import { hasPermission, useMe } from '../../application/use-me';
import { AdminError, AdminLoading } from './admin-feedback';

const navigation = [
  {
    label: 'Tổng quan',
    href: '/quan-tri/dashboard',
    permission: 'dashboard:read',
    icon: DashboardOutlinedIcon,
  },
  {
    label: 'Giao diện',
    href: '/quan-tri/themes',
    permission: 'theme:read',
    icon: LayersOutlinedIcon,
  },
  {
    label: 'Danh mục',
    href: '/quan-tri/danh-muc',
    permission: 'category:manage',
    icon: CategoryOutlinedIcon,
  },
  {
    label: 'Đơn đặt mua',
    href: '/quan-tri/don-dat-mua',
    permission: 'order_request:read',
    icon: ReceiptLongOutlinedIcon,
  },
  {
    label: 'Liên hệ',
    href: '/quan-tri/lien-he',
    permission: 'contact_request:read',
    icon: MailOutlineIcon,
  },
  {
    label: 'Người dùng',
    href: '/quan-tri/users',
    permission: 'user:read',
    icon: PeopleOutlineIcon,
  },
  {
    label: 'Vai trò & phân quyền',
    href: '/quan-tri/roles',
    permission: 'role:manage',
    icon: ShieldOutlinedIcon,
  },
  {
    label: 'Cài đặt',
    href: '/quan-tri/settings',
    permission: 'setting:manage',
    icon: SettingsOutlinedIcon,
  },
  {
    label: 'Nhật ký hoạt động',
    href: '/quan-tri/audit',
    permission: 'audit:read',
    icon: HistoryOutlinedIcon,
  },
];

const drawerWidth = 264;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const me = useMe();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const visibleItems = navigation.filter((item) => hasPermission(me.data, item.permission));
  const activeItem = navigation.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  useEffect(() => {
    if (!getAccessToken()) {
      const next = window.location.pathname + window.location.search;
      router.replace(`/dang-nhap?next=${encodeURIComponent(next)}`);
    }
  }, [me.accessToken, router]);

  async function logout() {
    setLoggingOut(true);
    try {
      await authRequest<void>('/auth/logout', { method: 'POST' });
    } catch {
      // Always end the local session, including when the API is unavailable.
    } finally {
      await queryClient.cancelQueries({ queryKey: ['admin'] });
      clearAccessToken();
      queryClient.removeQueries({ queryKey: ['admin'] });
      router.replace('/dang-nhap');
      router.refresh();
    }
  }

  const sidebar = (
    <Box
      component="nav"
      aria-label="Điều hướng quản trị"
      sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
    >
      <Toolbar sx={{ gap: 1.5 }}>
        <ShieldOutlinedIcon />
        <Box>
          <Typography variant="h6" fontWeight={800}>
            Webstore
          </Typography>
          <Typography variant="caption" sx={{ color: '#b9d3ce' }}>
            Trang quản trị
          </Typography>
        </Box>
      </Toolbar>
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />
      <List sx={{ p: 1.5, flex: 1 }}>
        {visibleItems.map(({ label, href, icon: Icon }) => {
          const active = activeItem?.href === href;
          return (
            <ListItemButton
              component={Link}
              href={href}
              key={href}
              selected={active}
              aria-current={active ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
              sx={{
                borderRadius: 1,
                mb: 0.5,
                '&.Mui-selected': { bgcolor: 'rgba(255,255,255,0.14)' },
                '&:hover, &.Mui-selected:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
              }}
            >
              <ListItemIcon sx={{ color: 'inherit', minWidth: 38 }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={label} />
            </ListItemButton>
          );
        })}
        {me.isPending && <Typography sx={{ p: 2, color: '#b9d3ce' }}>Đang tải quyền…</Typography>}
        {me.isSuccess && !visibleItems.length && (
          <Typography sx={{ p: 2, color: '#b9d3ce' }}>
            Tài khoản chưa được cấp quyền quản trị.
          </Typography>
        )}
      </List>
      <Button
        component={Link}
        href="/"
        sx={{ m: 2, color: 'inherit', borderColor: 'rgba(255,255,255,0.3)' }}
        variant="outlined"
      >
        Xem cửa hàng
      </Button>
    </Box>
  );

  const drawerPaper = {
    width: drawerWidth,
    boxSizing: 'border-box',
    bgcolor: '#173b3a',
    color: 'white',
    border: 0,
  } as const;

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Drawer
        variant="permanent"
        sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': drawerPaper }}
      >
        {sidebar}
      </Drawer>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': drawerPaper }}
      >
        {sidebar}
      </Drawer>
      <Box sx={{ ml: { md: `${drawerWidth}px` }, minWidth: 0 }}>
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Toolbar sx={{ gap: { xs: 1, sm: 2 } }}>
            <IconButton
              aria-label="Mở menu quản trị"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography fontWeight={700} sx={{ flex: 1 }}>
              {activeItem?.label ?? 'Quản trị'}
            </Typography>
            {me.data && (
              <Stack direction="row" spacing={1} alignItems="center">
                <Avatar
                  sx={{ width: 32, height: 32, bgcolor: 'primary.light', color: 'primary.dark' }}
                >
                  {(me.data.name || me.data.email || 'A').charAt(0).toLocaleUpperCase('vi')}
                </Avatar>
                <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
                  {me.data.name || me.data.email}
                </Typography>
              </Stack>
            )}
            <Button
              color="inherit"
              onClick={logout}
              disabled={loggingOut}
              startIcon={<LogoutOutlinedIcon />}
            >
              {loggingOut ? 'Đang thoát…' : 'Đăng xuất'}
            </Button>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ p: { xs: 2, md: 3.5 }, maxWidth: 1600, mx: 'auto' }}>
          {me.isPending ? (
            <AdminLoading label="Đang tải tài khoản và quyền truy cập…" />
          ) : me.isError ? (
            <AdminError
              title="Không tải được tài khoản"
              message={authErrorMessage(me.error, 'Vui lòng thử tải lại tài khoản.')}
              onRetry={() => void me.refetch()}
            />
          ) : me.data ? (
            children
          ) : (
            <Alert severity="info">Vui lòng đăng nhập để tiếp tục.</Alert>
          )}
        </Box>
      </Box>
    </Box>
  );
}
