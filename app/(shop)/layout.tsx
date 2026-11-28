import Link from 'next/link';
import { AppBar, Box, Container, Link as MuiLink, Toolbar, Typography } from '@mui/material';

export default function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: 72, justifyContent: 'space-between' }}>
            <MuiLink component={Link} href="/" underline="none" color="text.primary" sx={{ fontWeight: 800, fontSize: 20 }}>
              Kho Giao Diện
            </MuiLink>
            <Box sx={{ display: 'flex', gap: { xs: 2, sm: 3 }, color: 'text.secondary' }}>
              <MuiLink component={Link} href="/kho-giao-dien" underline="hover" color="inherit">Kho giao diện</MuiLink>
              <MuiLink component={Link} href="/lien-he" underline="hover" color="inherit">Liên hệ</MuiLink>
            </Box>
          </Toolbar>
        </Container>
      </AppBar>
      <Box component="main">{children}</Box>
      <Box component="footer" sx={{ mt: 10, py: 4, borderTop: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary">Kho Giao Diện · Tư vấn và triển khai website</Typography>
        </Container>
      </Box>
    </>
  );
}
