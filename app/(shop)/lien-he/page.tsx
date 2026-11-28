import { Button, Container, Stack, TextField, Typography } from '@mui/material';

export default function ContactPage() {
  return (
    <Container component="section" maxWidth="sm" sx={{ py: 7 }}>
      <Typography component="h1" variant="h3">Liên hệ tư vấn</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>Biểu mẫu liên hệ sẽ gửi yêu cầu tới API và lưu thành contact request.</Typography>
      <Stack component="form" spacing={2} sx={{ mt: 3 }}>
        <TextField label="Họ tên" autoComplete="name" required />
        <TextField label="Email" type="email" autoComplete="email" required />
        <TextField label="Nội dung" multiline rows={5} />
        <Button variant="contained" type="button" sx={{ alignSelf: 'flex-start' }}>Gửi yêu cầu (đang hoàn thiện)</Button>
      </Stack>
    </Container>
  );
}
