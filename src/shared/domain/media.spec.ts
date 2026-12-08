import { describe, expect, it } from 'vitest';
import { mediaId, mediaIdSchema, mediaReferenceSchema, mediaUrl } from './media';

const image = {
  _id: '674000000000000000000001',
  url: 'https://cdn.example.test/store.jpg',
  type: 'image' as const,
  mimeType: 'image/jpeg',
  size: 0,
};

describe('catalog media references', () => {
  it('reads resolved objects, legacy URLs, and unresolved IDs', () => {
    for (const value of [image, image.url, '/images/store.jpg', image._id]) {
      expect(mediaReferenceSchema.parse(value)).toEqual(value);
    }
    expect(mediaUrl(image)).toBe(image.url);
    expect(mediaUrl(image.url)).toBe(image.url);
    expect(mediaUrl('/images/store.jpg')).toBe('/images/store.jpg');
  });

  it.each([
    null,
    undefined,
    '',
    image._id,
    'javascript:alert(1)',
    '//external.test/a.jpg',
    '/\\external.test/a.jpg',
    'https://',
    '/images/a b.jpg',
  ])('leaves the image fallback available for %j', (value) =>
    expect(mediaUrl(value)).toBeUndefined(),
  );

  it('uses the same URL validation for resolved media', () => {
    expect(mediaUrl({ ...image, url: '' })).toBeUndefined();
    expect(mediaUrl({ ...image, url: 'javascript:alert(1)' })).toBeUndefined();
    expect(mediaUrl({ ...image, url: '/images/store.jpg' })).toBe('/images/store.jpg');
  });

  it('extracts only ObjectIds for theme writes', () => {
    expect(mediaId(image)).toBe(image._id);
    expect(mediaId(image._id)).toBe(image._id);
    expect(mediaId(image.url)).toBeUndefined();
    expect(mediaId(null)).toBeUndefined();
    expect(mediaIdSchema.safeParse(image).success).toBe(false);
    expect(mediaIdSchema.safeParse(image.url).success).toBe(false);
  });
});
