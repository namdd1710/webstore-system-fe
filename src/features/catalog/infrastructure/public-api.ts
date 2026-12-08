import { z } from 'zod';
import { mediaReferenceSchema, type MediaReference } from '@/shared/domain/media';
import { apiRequest } from '@/shared/infrastructure/http/api-client';

const idSchema = z.string().min(1);
export type PublicMedia = MediaReference;

export const categorySchema = z.object({
  _id: idSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().nullish(),
  themeCount: z.number().nonnegative(),
  thumbnail: mediaReferenceSchema.nullish(),
});
export type PublicCategory = z.infer<typeof categorySchema>;

export const themeSchema = z
  .object({
    _id: idSchema,
    name: z.string().min(1),
    slug: z.string().min(1),
    shortDescription: z.string().nullish(),
    description: z.string().nullish(),
    categoryIds: z.array(idSchema).nullish(),
    thumbnail: mediaReferenceSchema.nullish(),
    gallery: z.array(mediaReferenceSchema).nullish(),
    demoUrl: z.string().nullish(),
    demoType: z.enum(['internal', 'external']).optional(),
    price: z.number().nonnegative().nullish(),
    salePrice: z.number().nonnegative().nullish(),
    currency: z.string().nullish(),
    techStack: z.array(z.string()).nullish(),
    currentVersion: z.string().nullish(),
    isFeatured: z.boolean().optional(),
    publishedAt: z.string().nullish(),
    seo: z
      .object({
        title: z.string().nullish(),
        description: z.string().nullish(),
        keywords: z.array(z.string()).optional(),
        ogImage: mediaReferenceSchema.nullish(),
      })
      .nullish(),
  })
  .transform((value) => ({
    ...value,
    categoryIds: value.categoryIds ?? [],
    gallery: value.gallery ?? [],
    techStack: value.techStack ?? [],
  }));
export type PublicTheme = z.infer<typeof themeSchema>;

const paginationSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export const publicThemePageSchema = z.object({
  items: z.array(themeSchema),
  pagination: paginationSchema,
});
export type PublicThemePage = z.infer<typeof publicThemePageSchema>;

export type ThemeSort = 'newest' | 'popular' | 'price_asc' | 'price_desc';
export interface ThemeFilters {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: ThemeSort;
  isFeatured?: boolean;
  page?: number;
  limit?: number;
}

// Other public endpoints may use the standard `{ data }` response envelope.
export function unwrapData(value: unknown): unknown {
  if (value && typeof value === 'object' && 'data' in value) return value.data;
  return value;
}

export async function getPublicThemes(filters: ThemeFilters, signal?: AbortSignal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  return publicThemePageSchema.parse(await apiRequest<unknown>(`/themes?${query}`, { signal }));
}

export async function getPublicTheme(slug: string, signal?: AbortSignal) {
  return themeSchema.parse(
    await apiRequest<unknown>(`/themes/${encodeURIComponent(slug)}`, { signal }),
  );
}

export async function getRelatedThemes(slug: string, signal?: AbortSignal) {
  return z
    .array(themeSchema)
    .parse(await apiRequest<unknown>(`/themes/${encodeURIComponent(slug)}/related`, { signal }));
}

export async function getPublicCategories(signal?: AbortSignal) {
  return z.array(categorySchema).parse(await apiRequest<unknown>('/categories', { signal }));
}
