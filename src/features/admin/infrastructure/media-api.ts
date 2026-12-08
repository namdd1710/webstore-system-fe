'use client';

import { mediaIdSchema, mediaUrl, resolvedMediaSchema } from '@/shared/domain/media';
import {
  imageFileError,
  imageMetadataSchema,
  type ImageMetadata,
} from '../application/media-form-schema';
import { authRequest } from './auth-api';

const uploadedImageSchema = resolvedMediaSchema.extend({
  _id: mediaIdSchema,
  url: resolvedMediaSchema.shape.url.refine((url) => Boolean(mediaUrl(url))),
});
export type UploadedImage = ReturnType<typeof uploadedImageSchema.parse>;

export async function uploadThemeImage(input: File | ImageMetadata): Promise<UploadedImage> {
  let body: FormData | string;
  if (input instanceof File) {
    const error = imageFileError(input);
    if (error) throw new Error(error);
    body = new FormData();
    body.append('file', input);
    body.append('type', 'image');
  } else {
    body = JSON.stringify(imageMetadataSchema.parse(input));
  }
  return uploadedImageSchema.parse(
    await authRequest<unknown>('/admin/media/upload', { method: 'POST', body }),
  );
}
