import { Typography } from '@mui/material';

export default function AdminDashboardPage() {
  return (
    <>
      <Typography component="h1" variant="h4">Tổng quan</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        Dashboard lead và hoạt động sẽ hiển thị khi các module API hoàn tất.
      </Typography>
    </>
  );
}
