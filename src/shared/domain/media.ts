import { z } from 'zod';

export const mediaIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Mã ảnh không hợp lệ.');

export const resolvedMediaSchema = z.object({
  _id: z.string().min(1),
  url: z.string(),
  type: z.enum(['image', 'file']).optional(),
  mimeType: z.string().optional(),
  size: z.number().nonnegative().optional(),
});

// Read responses can also contain legacy URLs or unresolved media IDs.
export const mediaReferenceSchema = z.union([z.string().min(1), resolvedMediaSchema]);
export type MediaReference = z.infer<typeof mediaReferenceSchema>;

export function mediaId(media: MediaReference | null | undefined): string | undefined {
  const id = typeof media === 'string' ? media : media?._id;
  return mediaIdSchema.safeParse(id).success ? id : undefined;
}

export function mediaUrl(media: MediaReference | null | undefined): string | undefined {
  const url = (typeof media === 'string' ? media : media?.url)?.trim();
  if (!url || /[\\\s]/.test(url)) return undefined;
  if (/^\/(?!\/)/.test(url)) return url;
  if (!/^https?:\/\//i.test(url)) return undefined;
  try {
    return ['http:', 'https:'].includes(new URL(url).protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}
