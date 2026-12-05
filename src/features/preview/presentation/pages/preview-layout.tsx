import { Box } from '@mui/material';

export default function PreviewLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Box component="main" sx={{ minHeight: '100vh', bgcolor: 'background.paper' }}>
      {children}
    </Box>
  );
}
