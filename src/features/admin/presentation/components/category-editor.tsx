'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
} from '@mui/material';
import {
  categoryFormSchema,
  type CategoryFormValues,
} from '../../application/catalog-form-schemas';
import { refreshCatalog } from '../../application/use-admin-catalog';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { saveCategory, type AdminCategory } from '../../infrastructure/catalog-api';
import { CatalogTextField } from './catalog-form-controls';

export function CategoryEditor({
  category,
  onClose,
  onSaved,
}: {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const canSave = hasPermission(me, 'category:manage');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug ?? '',
      description: category?.description ?? '',
      order: category?.order ?? 0,
    },
  });
  const mutation = useMutation({
    mutationFn: (values: CategoryFormValues) => saveCategory(category?.id, values),
    onSuccess: async () => {
      await refreshCatalog(queryClient);
      onSaved();
    },
  });
  const busy = isSubmitting || mutation.isPending;

  async function submit(values: CategoryFormValues) {
    if (!canSave || mutation.isPending) return;
    try {
      await mutation.mutateAsync(values);
    } catch {
      // Keep the entered values; the mutation error is shown in the dialog.
    }
  }

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={busy ? undefined : onClose}
      aria-labelledby="category-editor-title"
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(submit)}
        aria-busy={busy}
        sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <DialogTitle id="category-editor-title">
          {category ? 'Sửa danh mục' : 'Tạo danh mục'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <CatalogTextField
              label="Tên danh mục"
              required
              autoFocus
              registration={register('name')}
              error={errors.name?.message}
              disabled={busy}
            />
            <CatalogTextField
              label="Slug"
              required
              registration={register('slug')}
              error={errors.slug?.message}
              helperText="Ví dụ: thuong-mai-dien-tu"
              disabled={busy}
            />
            <CatalogTextField
              label="Mô tả"
              multiline
              minRows={3}
              registration={register('description')}
              error={errors.description?.message}
              helperText="Tối đa 1.000 ký tự."
              disabled={busy}
            />
            <CatalogTextField
              label="Thứ tự"
              type="number"
              required
              slotProps={{ htmlInput: { min: 0, max: 10000, step: 1 } }}
              registration={register('order', { valueAsNumber: true })}
              error={errors.order?.message}
              helperText="Danh mục có thứ tự nhỏ hơn được hiển thị trước."
              disabled={busy}
            />
            {mutation.isError && (
              <Alert severity="error">
                {authErrorMessage(mutation.error, 'Không lưu được danh mục. Vui lòng thử lại.')}
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          {canSave && (
            <Button type="submit" variant="contained" disabled={busy}>
              {busy ? 'Đang lưu…' : 'Lưu danh mục'}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  );
}
