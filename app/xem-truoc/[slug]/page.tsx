import { Box, Container, Typography } from '@mui/material';

export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.paper', display: 'grid', placeItems: 'center', p: 3 }}>
      <Container maxWidth="md" sx={{ textAlign: 'center' }}>
        <Typography variant="overline" color="primary.main" fontWeight={700}>BẢN XEM TRƯỚC</Typography>
        <Typography component="h1" variant="h3" sx={{ mt: 1 }}>Demo: {slug}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>Preview được tách layout để nhúng độc lập trong iframe.</Typography>
      </Container>
    </Box>
  );
}
