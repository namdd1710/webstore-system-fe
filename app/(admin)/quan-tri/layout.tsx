import Link from 'next/link';
import { Box, Drawer, Link as MuiLink, List, ListItemButton, ListItemText, Toolbar, Typography } from '@mui/material';

const nav = [
  ['Tổng quan', '/quan-tri'],
  ['Giao diện', '/quan-tri/themes'],
  ['Danh mục', '/quan-tri/danh-muc'],
  ['Đơn đặt mua', '/quan-tri/don-dat-mua'],
  ['Người dùng & vai trò', '/quan-tri/roles'],
];

const drawerWidth = 250;

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Drawer
        variant="permanent"
        sx={{ width: drawerWidth, flexShrink: 0, display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box', bgcolor: '#173b3a', color: 'white', border: 0 } }}
      >
        <Toolbar><Typography variant="h6" fontWeight={800}>Quản trị</Typography></Toolbar>
        <List sx={{ px: 1.5 }}>
          {nav.map(([label, href]) => (
            <ListItemButton component={Link} href={href} key={href} sx={{ borderRadius: 1, mb: 0.5 }}>
              <ListItemText primary={label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
      <Box sx={{ ml: { md: `${drawerWidth}px` } }}>
        <Box component="header" sx={{ px: 3.5, py: 2, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="body2" color="text.secondary">Webstore System</Typography>
          <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 2, overflowX: 'auto', mt: 1.5 }}>
            {nav.map(([label, href]) => (
              <MuiLink component={Link} href={href} key={href} variant="body2" color="text.primary" underline="hover" noWrap>
                {label}
              </MuiLink>
            ))}
          </Box>
        </Box>
        <Box component="main" sx={{ p: { xs: 2, md: 3.5 } }}>{children}</Box>
      </Box>
    </Box>
  );
}
