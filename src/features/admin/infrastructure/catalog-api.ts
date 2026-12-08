'use client';

import { z } from 'zod';
import { mediaReferenceSchema } from '@/shared/domain/media';
import type { CategoryFormValues, ThemeFormValues } from '../application/catalog-form-schemas';
import { themeWritePayload } from '../application/catalog-form-schemas';
import { authRequest } from './auth-api';

const identity = { _id: z.string().min(1).optional(), id: z.string().min(1).optional() };
const hasId = (value: { _id?: string; id?: string }) => Boolean(value._id || value.id);
const entityId = (value: { _id?: string; id?: string }) => (value._id || value.id)!;

const categorySchema = z
  .object({
    ...identity,
    name: z.string(),
    slug: z.string(),
    description: z.string().nullish(),
    order: z.number().int().default(0),
    status: z.enum(['active', 'inactive']).default('active'),
    themeCount: z.number().nonnegative().default(0),
  })
  .refine(hasId, 'Category is missing its ID')
  .transform((value) => ({ ...value, id: entityId(value), description: value.description ?? '' }));

const categoryReference = z.union([
  z.string().min(1),
  z.object({ ...identity, name: z.string().optional() }).refine(hasId),
]);
const themeSchema = z
  .object({
    ...identity,
    name: z.string(),
    slug: z.string(),
    shortDescription: z.string().nullish(),
    price: z.number().nonnegative().default(0),
    currency: z.string().default('VND'),
    status: z.enum(['draft', 'published', 'archived']),
    categoryIds: z.array(categoryReference).default([]),
    demoUrl: z.string().nullish(),
    thumbnail: mediaReferenceSchema.nullish(),
    gallery: z.array(mediaReferenceSchema).nullish(),
    seo: z
      .object({
        title: z.string().nullish(),
        description: z.string().nullish(),
        keywords: z.array(z.string()).optional(),
        ogImage: mediaReferenceSchema.nullish(),
      })
      .nullish(),
  })
  .refine(hasId, 'Theme is missing its ID')
  .transform((value) => ({
    ...value,
    id: entityId(value),
    shortDescription: value.shortDescription ?? '',
    demoUrl: value.demoUrl ?? '',
    gallery: value.gallery ?? [],
    categoryIds: value.categoryIds.map((category) =>
      typeof category === 'string' ? category : entityId(category),
    ),
    categoryNames: Object.fromEntries(
      value.categoryIds.flatMap((category) =>
        typeof category !== 'string' && category.name ? [[entityId(category), category.name]] : [],
      ),
    ) as Record<string, string>,
  }));

const themePageSchema = z.object({
  items: z.array(themeSchema),
  pagination: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});
const categoryListSchema = z.union([
  z.array(categorySchema),
  z.object({ items: z.array(categorySchema) }).transform(({ items }) => items),
]);

export type AdminTheme = z.infer<typeof themeSchema>;
export type AdminCategory = z.infer<typeof categorySchema>;

export async function getAdminThemes(page: number, signal?: AbortSignal) {
  return themePageSchema.parse(
    await authRequest<unknown>(`/admin/themes?page=${page}&limit=10`, { signal }),
  );
}

export async function getCatalogCategories(admin: boolean, signal?: AbortSignal) {
  const categories = categoryListSchema.parse(
    await authRequest<unknown>(
      admin ? '/admin/categories' : '/categories',
      { signal },
      { authenticated: admin },
    ),
  );
  return categories.sort(
    (left, right) => left.order - right.order || left.name.localeCompare(right.name, 'vi'),
  );
}

export async function saveTheme(id: string | undefined, values: ThemeFormValues): Promise<void> {
  await authRequest<unknown>(id ? `/admin/themes/${encodeURIComponent(id)}` : '/admin/themes', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify(themeWritePayload(values)),
  });
}

export async function publishTheme(id: string): Promise<void> {
  await authRequest<unknown>(`/admin/themes/${encodeURIComponent(id)}/publish`, { method: 'POST' });
}

export async function deleteTheme(id: string): Promise<void> {
  await authRequest<unknown>(`/admin/themes/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function saveCategory(
  id: string | undefined,
  values: CategoryFormValues,
): Promise<void> {
  await authRequest<unknown>(
    id ? `/admin/categories/${encodeURIComponent(id)}` : '/admin/categories',
    {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(values),
    },
  );
}

export async function deleteCategory(id: string): Promise<void> {
  await authRequest<unknown>(`/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
