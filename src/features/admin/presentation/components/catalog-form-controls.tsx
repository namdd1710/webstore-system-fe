'use client';

import type { UseFormRegisterReturn } from 'react-hook-form';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  type TextFieldProps,
} from '@mui/material';

export function CatalogTextField({
  registration,
  error,
  ...props
}: Omit<TextFieldProps, 'error'> & { registration: UseFormRegisterReturn; error?: string }) {
  const { ref, ...field } = registration;
  return (
    <TextField
      fullWidth
      {...props}
      {...field}
      inputRef={ref}
      error={Boolean(error)}
      helperText={error || props.helperText}
    />
  );
}

export function CatalogDeleteDialog({
  title,
  message,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open
      fullWidth
      maxWidth="xs"
      onClose={busy ? undefined : onClose}
      aria-labelledby="catalog-delete-title"
      aria-describedby="catalog-delete-message"
    >
      <DialogTitle id="catalog-delete-title">{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id="catalog-delete-message">{message}</DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Hủy
        </Button>
        <Button color="error" variant="contained" onClick={onConfirm} disabled={busy}>
          {busy ? 'Đang xóa…' : 'Xác nhận xóa'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
