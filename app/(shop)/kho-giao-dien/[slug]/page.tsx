import Link from 'next/link';
import ArrowBack from '@mui/icons-material/ArrowBack';
import OpenInNew from '@mui/icons-material/OpenInNew';
import { Button, Container, Link as MuiLink, Stack, Typography } from '@mui/material';

export default async function ThemeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Container component="section" maxWidth="lg" sx={{ py: 7 }}>
      <MuiLink component={Link} href="/kho-giao-dien" underline="hover" color="text.secondary">
        <Stack direction="row" alignItems="center" spacing={0.5}><ArrowBack fontSize="small" /><span>Kho giao diện</span></Stack>
      </MuiLink>
      <Typography component="h1" variant="h3" sx={{ mt: 4 }}>Chi tiết giao diện</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>Mã giao diện: {slug}. Nội dung, gallery và form đặt mua sẽ được nạp từ API.</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
        <Button component={Link} href={`/xem-truoc/${slug}`} variant="contained" endIcon={<OpenInNew />}>Xem trước</Button>
        <Button component={Link} href="/lien-he" variant="outlined" color="inherit">Gửi yêu cầu tư vấn</Button>
      </Stack>
    </Container>
  );
}
