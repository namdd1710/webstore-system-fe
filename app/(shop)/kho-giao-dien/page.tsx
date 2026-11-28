import { Box, Container, Typography } from '@mui/material';

export default function ThemeCatalogPage() {
  return (
    <Container component="section" maxWidth="lg" sx={{ py: 8 }}>
      <Typography variant="overline" color="primary.main" fontWeight={700}>DANH MỤC</Typography>
      <Typography component="h1" variant="h3" sx={{ mt: 1 }}>Kho giao diện</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>Danh sách, tìm kiếm, bộ lọc và phân trang sẽ kết nối API catalog tại đây.</Typography>
      <Box sx={{ mt: 3.5, p: 3.5, border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper' }}>
        <Typography color="text.secondary">Chưa có giao diện được xuất bản.</Typography>
      </Box>
    </Container>
  );
}
