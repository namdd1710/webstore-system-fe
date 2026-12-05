import { Box } from '@mui/material';
import { SiteFooter, SiteHeader } from '../components/site-chrome';

export default function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <SiteHeader />
      <Box component="main" id="noi-dung" sx={{ minHeight: '60vh' }}>
        {children}
      </Box>
      <SiteFooter />
    </>
  );
}
