'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { mediaUrl, type MediaReference } from '@/shared/domain/media';
import { ThemeImage } from '@/features/catalog/presentation/components/theme-image';
import {
  imageAccept,
  imageFileError,
  imageMetadataSchema,
  imageMimeSchema,
  type ImageMetadata,
} from '../../application/media-form-schema';
import { authErrorMessage } from '../../infrastructure/auth-api';
import type { AdminTheme } from '../../infrastructure/catalog-api';
import { uploadThemeImage } from '../../infrastructure/media-api';
import { CatalogTextField } from './catalog-form-controls';

type Target = 'thumbnail' | 'gallery' | 'ogImage';
type MetadataValues = Omit<ImageMetadata, 'type' | 'originalName'>;
const labels: Record<Target, string> = {
  thumbnail: 'Ảnh đại diện',
  gallery: 'Bộ sưu tập ảnh',
  ogImage: 'Ảnh chia sẻ',
};
const metadataFormSchema = imageMetadataSchema.omit({ type: true, originalName: true });

function MediaPreview({
  media,
  label,
  disabled,
  onRemove,
}: {
  media: MediaReference;
  label: string;
  disabled: boolean;
  onRemove?: () => void;
}) {
  return (
    <Paper variant="outlined" sx={{ width: 152, flexShrink: 0, overflow: 'hidden' }}>
      <Box sx={{ height: 112 }}>
        <ThemeImage src={mediaUrl(media)} alt={label} />
      </Box>
      {onRemove && (
        <Button
          fullWidth
          size="small"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Xóa ${label}`}
        >
          Xóa ảnh
        </Button>
      )}
    </Paper>
  );
}

export function ThemeMediaFields({
  theme,
  canManage,
  disabled,
  galleryError,
  onBusyChange,
  onThumbnailChange,
  onGalleryChange,
  onOgImageChange,
}: {
  theme: AdminTheme | null;
  canManage: boolean;
  disabled: boolean;
  galleryError?: string;
  onBusyChange: (busy: boolean) => void;
  onThumbnailChange: (media: MediaReference | null) => void;
  onGalleryChange: (media: MediaReference[]) => void;
  onOgImageChange: (media: MediaReference | null) => void;
}) {
  const [thumbnail, setThumbnail] = useState(theme?.thumbnail ?? null);
  const [gallery, setGallery] = useState(theme?.gallery ?? []);
  const [ogImage, setOgImage] = useState(theme?.seo?.ogImage ?? null);
  const [target, setTarget] = useState<Target>('thumbnail');
  const [mode, setMode] = useState<'file' | 'url'>('file');
  const [fileError, setFileError] = useState<string>();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<MetadataValues>({
    resolver: zodResolver(metadataFormSchema),
    defaultValues: { url: '', filename: '', mimeType: 'image/jpeg', size: 0 },
  });
  const upload = useMutation({
    mutationFn: ({ input }: { input: File | ImageMetadata; target: Target }) =>
      uploadThemeImage(input),
    onMutate: () => onBusyChange(true),
    onSuccess: (media, variables) => {
      if (variables.target === 'thumbnail') {
        setThumbnail(media);
        onThumbnailChange(media);
      } else if (variables.target === 'ogImage') {
        setOgImage(media);
        onOgImageChange(media);
      } else {
        const next = [...gallery, media];
        setGallery(next);
        onGalleryChange(next);
      }
    },
    onSettled: () => onBusyChange(false),
  });
  const busy = disabled || upload.isPending;
  const limitReached = target === 'gallery' && gallery.length >= 30;

  function uploadImage(input: File | ImageMetadata) {
    if (!canManage || busy || limitReached) return;
    setFileError(undefined);
    upload.mutate({ input, target });
  }
  const submitMetadata = handleSubmit((values) =>
    uploadImage({ ...values, type: 'image', originalName: values.filename }),
  );

  return (
    <Stack component="section" aria-label="Hình ảnh giao diện" spacing={2}>
      <Typography component="h3" variant="h6">
        Hình ảnh
      </Typography>
      {(
        [
          ['thumbnail', thumbnail ? [thumbnail] : []],
          ['gallery', gallery],
          ['ogImage', ogImage ? [ogImage] : []],
        ] as [Target, MediaReference[]][]
      ).map(([kind, media]) => (
        <Box key={kind} component="section" aria-label={labels[kind]}>
          <Typography fontWeight={600} sx={{ mb: 1 }}>
            {labels[kind]}
          </Typography>
          {media.length ? (
            <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 1 }}>
              {media.map((item, index) => (
                <MediaPreview
                  key={`${typeof item === 'string' ? item : item._id}-${index}`}
                  media={item}
                  label={`${labels[kind]} ${index + 1}`}
                  disabled={busy}
                  onRemove={
                    canManage
                      ? () => {
                          if (busy) return;
                          if (kind === 'thumbnail') {
                            setThumbnail(null);
                            onThumbnailChange(null);
                          } else if (kind === 'ogImage') {
                            setOgImage(null);
                            onOgImageChange(null);
                          } else {
                            const next = gallery.filter((_, itemIndex) => itemIndex !== index);
                            setGallery(next);
                            onGalleryChange(next);
                          }
                        }
                      : undefined
                  }
                />
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Chưa có ảnh.
            </Typography>
          )}
        </Box>
      ))}
      {galleryError && <Alert severity="error">{galleryError}</Alert>}
      {canManage ? (
        <Stack spacing={2}>
          <TextField
            select
            label="Dùng ảnh cho"
            value={target}
            disabled={busy}
            onChange={(event) => setTarget(event.target.value as Target)}
          >
            {Object.entries(labels).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          <Tabs
            value={mode}
            onChange={(_, value: 'file' | 'url') => {
              setMode(value);
              setFileError(undefined);
              upload.reset();
            }}
            aria-label="Cách thêm ảnh"
          >
            <Tab value="file" label="Tải tệp ảnh" disabled={busy} />
            <Tab value="url" label="Dùng URL ảnh" disabled={busy} />
          </Tabs>
          {limitReached && (
            <Alert severity="info">
              Bộ sưu tập có tối đa 30 ảnh. Xóa một ảnh để thêm ảnh khác.
            </Alert>
          )}
          {mode === 'file' ? (
            <TextField
              label="Chọn tệp ảnh"
              type="file"
              disabled={busy || limitReached}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { accept: imageAccept } }}
              helperText="JPEG, PNG, GIF, WebP hoặc AVIF, tối đa 10 MB. Nếu tải tệp chưa được hỗ trợ, hãy chọn Dùng URL ảnh."
              onChange={(event) => {
                const input = event.target as HTMLInputElement;
                const file = input.files?.[0];
                input.value = '';
                if (!file) return;
                const error = imageFileError(file);
                setFileError(error);
                if (!error) uploadImage(file);
              }}
            />
          ) : (
            <Stack
              spacing={2}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
                  event.preventDefault();
                  void submitMetadata();
                }
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Đăng ký ảnh đã có URL khi máy chủ chưa hỗ trợ tải tệp.
              </Typography>
              <CatalogTextField
                label="URL ảnh"
                registration={register('url')}
                error={errors.url?.message}
                disabled={busy || limitReached}
              />
              <CatalogTextField
                label="Tên tệp ảnh"
                registration={register('filename')}
                error={errors.filename?.message}
                disabled={busy || limitReached}
                helperText="Ví dụ: cua-hang.jpg"
              />
              <Controller
                name="mimeType"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <TextField
                    {...field}
                    inputRef={ref}
                    select
                    label="Định dạng ảnh"
                    disabled={busy || limitReached}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  >
                    {imageMimeSchema.options.map((mimeType) => (
                      <MenuItem key={mimeType} value={mimeType}>
                        {mimeType}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <CatalogTextField
                label="Dung lượng (byte)"
                type="number"
                registration={register('size', { valueAsNumber: true })}
                error={errors.size?.message}
                disabled={busy || limitReached}
                slotProps={{ htmlInput: { min: 0, max: 10485760, step: 1 } }}
                helperText="Dùng 0 nếu chưa biết dung lượng."
              />
              <Button
                type="button"
                variant="outlined"
                disabled={busy || limitReached}
                onClick={submitMetadata}
              >
                Thêm ảnh từ URL
              </Button>
            </Stack>
          )}
          {upload.isPending && <Typography role="status">Đang tải ảnh…</Typography>}
          {(fileError || upload.isError) && (
            <Alert severity="error">
              {fileError ||
                authErrorMessage(upload.error, 'Không thêm được ảnh. Vui lòng thử lại.')}
            </Alert>
          )}
          {upload.isSuccess && !fileError && (
            <Alert severity="success" role="status">
              Đã thêm ảnh. Lưu giao diện để áp dụng.
            </Alert>
          )}
        </Stack>
      ) : (
        <Typography variant="body2" color="text.secondary">
          Bạn cần quyền media:manage để tải ảnh.
        </Typography>
      )}
    </Stack>
  );
}
