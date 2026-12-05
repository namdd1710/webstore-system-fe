import { z } from 'zod';
import { apiRequest } from '@/shared/infrastructure/http/api-client';

const mediaSchema = z.union([
  z.string(),
  z.object({ _id: z.string().optional(), url: z.string().optional(), alt: z.string().optional() }),
]);
export type PublicMedia = z.infer<typeof mediaSchema>;

const identity = { _id: z.string().optional(), id: z.string().optional() };
export const categorySchema = z
  .object({
    ...identity,
    name: z.string().min(1),
    slug: z.string().min(1),
    description: z.string().nullish(),
    themeCount: z.number().nonnegative().optional(),
    thumbnail: mediaSchema.nullish(),
  })
  .refine((value) => value._id || value.id, 'Category ID is missing')
  .transform((value) => ({ ...value, _id: (value._id ?? value.id)! }));
export type PublicCategory = z.infer<typeof categorySchema>;

const categoryReference = z.union([z.string(), categorySchema]);
export const themeSchema = z
  .object({
    ...identity,
    name: z.string().min(1),
    slug: z.string().min(1),
    shortDescription: z.string().nullish(),
    description: z.string().nullish(),
    categoryIds: z.array(categoryReference).nullish(),
    categories: z.array(categorySchema).nullish(),
    thumbnail: mediaSchema.nullish(),
    gallery: z.array(mediaSchema).nullish(),
    demoUrl: z.string().nullish(),
    demoType: z.enum(['internal', 'external']).optional(),
    price: z.number().nonnegative().nullish(),
    salePrice: z.number().nonnegative().nullish(),
    currency: z.string().nullish(),
    techStack: z.array(z.string()).nullish(),
    currentVersion: z.string().nullish(),
    isFeatured: z.boolean().optional(),
    publishedAt: z.string().nullish(),
    seo: z.object({ title: z.string().nullish(), description: z.string().nullish() }).nullish(),
  })
  .refine((value) => value._id || value.id, 'Theme ID is missing')
  .transform((value) => ({
    ...value,
    _id: (value._id ?? value.id)!,
    categories:
      value.categories ??
      value.categoryIds?.filter(
        (category): category is PublicCategory => typeof category !== 'string',
      ) ??
      [],
    gallery: value.gallery ?? [],
    techStack: value.techStack ?? [],
  }));
export type PublicTheme = z.infer<typeof themeSchema>;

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
export interface PublicCollection<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export function unwrapData(value: unknown): unknown {
  if (value && typeof value === 'object' && 'data' in value) return value.data;
  return value;
}

function parseCollection<T extends z.ZodTypeAny>(
  schema: T,
  value: unknown,
  page = 1,
  limit = 9,
): PublicCollection<z.output<T>> {
  if (Array.isArray(value)) {
    const data = z.array(schema).parse(value);
    return {
      data,
      meta: { total: data.length, page, limit, totalPages: Math.ceil(data.length / limit) },
    };
  }
  const envelope = z
    .object({
      data: z.unknown().optional(),
      items: z.unknown().optional(),
      meta: z.unknown().optional(),
      total: z.number().nonnegative().optional(),
      page: z.number().positive().optional(),
      limit: z.number().positive().optional(),
    })
    .parse(value);
  if (envelope.data && !Array.isArray(envelope.data)) {
    return parseCollection(schema, envelope.data, page, limit);
  }
  const data = z.array(schema).parse(envelope.data ?? envelope.items);
  const meta = z
    .object({
      total: z
        .number()
        .nonnegative()
        .default(envelope.total ?? data.length),
      page: z
        .number()
        .int()
        .positive()
        .default(envelope.page ?? page),
      limit: z
        .number()
        .int()
        .positive()
        .default(envelope.limit ?? limit),
    })
    .parse(envelope.meta ?? {});
  return { data, meta: { ...meta, totalPages: Math.ceil(meta.total / meta.limit) } };
}

export async function getPublicThemes(filters: ThemeFilters, signal?: AbortSignal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const response = await apiRequest<unknown>(`/themes?${query}`, { signal });
  return parseCollection(themeSchema, response, filters.page, filters.limit);
}
export async function getPublicTheme(slug: string, signal?: AbortSignal) {
  return themeSchema.parse(
    unwrapData(await apiRequest<unknown>(`/themes/${encodeURIComponent(slug)}`, { signal })),
  );
}
export async function getRelatedThemes(slug: string, signal?: AbortSignal) {
  return parseCollection(
    themeSchema,
    await apiRequest<unknown>(`/themes/${encodeURIComponent(slug)}/related`, { signal }),
  ).data;
}
export async function getPublicCategories(signal?: AbortSignal) {
  return parseCollection(categorySchema, await apiRequest<unknown>('/categories', { signal })).data;
}
