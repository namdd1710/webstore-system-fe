import { z } from 'zod';
import { mediaUrl } from '@/shared/domain/media';

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
export const imageMimeSchema = z.enum([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/avif',
]);
export const imageAccept = imageMimeSchema.options.join(',');

export const imageMetadataSchema = z.object({
  type: z.literal('image'),
  url: z
    .string()
    .trim()
    .max(2048, 'Tối đa 2.048 ký tự.')
    .refine((value) => Boolean(mediaUrl(value)), 'Nhập URL http(s) hoặc đường dẫn bắt đầu bằng /.'),
  filename: z.string().trim().min(1, 'Vui lòng nhập tên tệp.').max(255, 'Tối đa 255 ký tự.'),
  originalName: z.string().trim().min(1).max(255),
  mimeType: imageMimeSchema,
  size: z.number().int().min(0).max(MAX_IMAGE_SIZE, 'Ảnh có dung lượng tối đa 10 MB.'),
});
export type ImageMetadata = z.infer<typeof imageMetadataSchema>;

export function imageFileError(file: File): string | undefined {
  if (!imageMimeSchema.safeParse(file.type).success)
    return 'Chọn ảnh JPEG, PNG, GIF, WebP hoặc AVIF.';
  if (file.size > MAX_IMAGE_SIZE) return 'Ảnh có dung lượng tối đa 10 MB.';
  if (!file.name.trim() || file.name.trim().length > 255) return 'Tên tệp có tối đa 255 ký tự.';
  return undefined;
}
