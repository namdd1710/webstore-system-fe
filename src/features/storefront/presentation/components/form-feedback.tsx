'use client';

import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import type { UseFormRegisterReturn } from 'react-hook-form';

export function Honeypot({ registration }: { registration: UseFormRegisterReturn<'website'> }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        overflow: 'hidden',
        clipPath: 'inset(50%)',
        whiteSpace: 'nowrap',
      }}
    >
      <TextField
        label="Website"
        tabIndex={-1}
        autoComplete="off"
        {...registration}
        slotProps={{ htmlInput: { tabIndex: -1 } }}
      />
    </Box>
  );
}
export function FormSuccess({ code, onReset }: { code?: string; onReset: () => void }) {
  return (
    <Stack role="status" alignItems="center" spacing={2} sx={{ py: 4, textAlign: 'center' }}>
      <CheckCircleOutlineRounded color="primary" sx={{ fontSize: 52 }} />
      <Typography component="h2" variant="h5">
        Yêu cầu đã được gửi
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 440 }}>
        Cảm ơn bạn đã chia sẻ. Chúng tôi sẽ liên hệ theo thông tin bạn cung cấp để trao đổi chi
        tiết.
      </Typography>
      {code && (
        <Typography sx={{ px: 2, py: 1, bgcolor: 'primary.light', borderRadius: 1 }}>
          Mã yêu cầu: <strong>{code}</strong>
        </Typography>
      )}
      <Button variant="outlined" onClick={onReset}>
        Gửi yêu cầu khác
      </Button>
    </Stack>
  );
}
