'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { mediaId } from '@/shared/domain/media';
import { themeFormSchema, type ThemeFormValues } from '../../application/catalog-form-schemas';
import { refreshCatalog, useCatalogCategories } from '../../application/use-admin-catalog';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { saveTheme, type AdminTheme } from '../../infrastructure/catalog-api';
import { AdminError } from './admin-feedback';
import { CatalogTextField } from './catalog-form-controls';
import { ThemeMediaFields } from './theme-media-fields';

export function ThemeEditor({
  theme,
  onClose,
  onSaved,
}: {
  theme: AdminTheme | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const categories = useCatalogCategories(true);
  const canSave = hasPermission(me, theme ? 'theme:update' : 'theme:create');
  const canManageMedia = hasPermission(me, 'media:manage');
  const [uploadBusy, setUploadBusy] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ThemeFormValues>({
    resolver: zodResolver(themeFormSchema),
    defaultValues: {
      name: theme?.name ?? '',
      slug: theme?.slug ?? '',
      shortDescription: theme?.shortDescription ?? '',
      price: theme?.price ?? 0,
      status: theme?.status ?? 'draft',
      categoryIds: theme?.categoryIds ?? [],
      demoUrl: theme?.demoUrl ?? '',
    },
  });
  const mutation = useMutation({
    mutationFn: (values: ThemeFormValues) => saveTheme(theme?.id, values),
    onSuccess: async () => {
      await refreshCatalog(queryClient);
      onSaved();
    },
  });
  const busy = isSubmitting || mutation.isPending || uploadBusy;
  const categoryOptions = new Map(
    (categories.data ?? []).map((category) => [
      category.id,
      `${category.name}${category.status === 'inactive' ? ' (Ngừng hoạt động)' : ''}`,
    ]),
  );
  // Keep existing references selectable even when only public categories are visible.
  for (const id of theme?.categoryIds ?? []) {
    if (!categoryOptions.has(id)) categoryOptions.set(id, theme?.categoryNames[id] || id);
  }

  async function submit(values: ThemeFormValues) {
    if (!canSave || mutation.isPending || uploadBusy) return;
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
      aria-labelledby="theme-editor-title"
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(submit)}
        aria-busy={busy}
        sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <DialogTitle id="theme-editor-title">
          {theme ? 'Sửa giao diện' : 'Tạo giao diện'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <CatalogTextField
              label="Tên giao diện"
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
              helperText="Ví dụ: cua-hang-toi-gian"
              disabled={busy}
            />
            <CatalogTextField
              label="Mô tả ngắn"
              multiline
              minRows={3}
              registration={register('shortDescription')}
              error={errors.shortDescription?.message}
              helperText="Tối đa 300 ký tự."
              disabled={busy}
            />
            <CatalogTextField
              label={`Giá (${theme?.currency ?? 'VND'})`}
              type="number"
              required
              slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
              registration={register('price', { valueAsNumber: true })}
              error={errors.price?.message}
              disabled={busy}
            />
            <Controller
              name="status"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <TextField
                  {...field}
                  inputRef={ref}
                  id="theme-status"
                  label="Trạng thái"
                  select
                  required
                  disabled={busy}
                  error={Boolean(fieldState.error)}
                  helperText={
                    fieldState.error?.message || 'Dùng thao tác Xuất bản để công khai giao diện.'
                  }
                >
                  <MenuItem value="draft">Bản nháp</MenuItem>
                  {theme?.status === 'published' && (
                    <MenuItem value="published" disabled>
                      Đã xuất bản
                    </MenuItem>
                  )}
                  <MenuItem value="archived">Lưu trữ</MenuItem>
                </TextField>
              )}
            />
            {categories.isError && (
              <AdminError
                title="Không tải được danh mục"
                message={authErrorMessage(categories.error, 'Vui lòng thử tải lại danh mục.')}
                onRetry={() => void categories.refetch()}
              />
            )}
            <Controller
              name="categoryIds"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <TextField
                  {...field}
                  inputRef={ref}
                  id="theme-categories"
                  label="Danh mục"
                  select
                  disabled={busy || categories.isPending || categories.isError}
                  error={Boolean(fieldState.error)}
                  helperText={
                    fieldState.error?.message ||
                    (categories.isPending
                      ? 'Đang tải danh mục…'
                      : 'Có thể chọn nhiều danh mục hoặc để trống.')
                  }
                  slotProps={{
                    select: {
                      multiple: true,
                      renderValue: (selected) =>
                        (selected as string[])
                          .map((id) => categoryOptions.get(id) || id)
                          .join(', '),
                    },
                  }}
                >
                  {[...categoryOptions].map(([id, name]) => (
                    <MenuItem key={id} value={id}>
                      {name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <CatalogTextField
              label="URL demo"
              registration={register('demoUrl')}
              error={errors.demoUrl?.message}
              helperText="Ví dụ: /demo/cua-hang hoặc https://demo.example.com"
              disabled={busy}
            />
            <ThemeMediaFields
              theme={theme}
              canManage={canManageMedia && canSave}
              disabled={busy}
              onBusyChange={setUploadBusy}
              onThumbnailChange={(media) =>
                setValue('thumbnail', mediaId(media) ?? null, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              onGalleryChange={(media) =>
                setValue(
                  'gallery',
                  media.map((item) => mediaId(item) ?? ''),
                  { shouldDirty: true, shouldValidate: true },
                )
              }
              onOgImageChange={(media) =>
                setValue(
                  'seo',
                  { ...theme?.seo, ogImage: mediaId(media) ?? null },
                  { shouldDirty: true, shouldValidate: true },
                )
              }
              galleryError={
                errors.gallery?.message ||
                (errors.gallery
                  ? 'Xóa hoặc thay thế ảnh URL cũ trước khi lưu bộ sưu tập.'
                  : undefined)
              }
            />
            {mutation.isError && (
              <Alert severity="error">
                {authErrorMessage(mutation.error, 'Không lưu được giao diện. Vui lòng thử lại.')}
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
              {uploadBusy ? 'Đang tải ảnh…' : busy ? 'Đang lưu…' : 'Lưu giao diện'}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  );
}
