import { Container, Typography } from '@mui/material';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Container component="section" maxWidth="lg" sx={{ py: 7 }}>
      <Typography component="h1" variant="h3">Danh mục: {slug}</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>Danh sách giao diện theo danh mục sẽ hiển thị tại đây.</Typography>
    </Container>
  );
}
