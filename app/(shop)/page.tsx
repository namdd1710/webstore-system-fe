import Link from 'next/link';
import ArrowForward from '@mui/icons-material/ArrowForward';
import { Box, Button, Container, Stack, Typography } from '@mui/material';

export default function HomePage() {
  return (
    <Container component="section" maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
      <Typography variant="overline" color="primary.main" fontWeight={700}>THƯ VIỆN WEBSITE CHỌN LỌC</Typography>
      <Typography component="h1" variant="h1" sx={{ maxWidth: 800, mt: 2, fontSize: { xs: 42, md: 68 } }}>
        Tìm giao diện phù hợp cho ý tưởng tiếp theo.
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 600, mt: 2.5, fontSize: 18, lineHeight: 1.7 }}>
        Khám phá mẫu website, trải nghiệm bản xem trước và gửi yêu cầu để được tư vấn triển khai.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 4 }}>
        <Button component={Link} href="/kho-giao-dien" variant="contained" endIcon={<ArrowForward />}>Khám phá giao diện</Button>
        <Button component={Link} href="/lien-he" variant="outlined" color="inherit">Trao đổi nhu cầu</Button>
      </Stack>
      <Box aria-hidden="true" sx={{ mt: 8, height: 1, width: '100%', bgcolor: 'divider' }} />
    </Container>
  );
}
