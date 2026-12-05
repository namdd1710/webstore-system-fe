'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { ApiError } from '@/shared/infrastructure/http/api-client';
import {
  getPublicCategories,
  getPublicTheme,
  getPublicThemes,
  getRelatedThemes,
  type ThemeFilters,
} from '@/features/catalog/infrastructure/public-api';
import { getPublicSettings } from '../infrastructure/settings-api';
import { createContactRequest, createOrderRequest } from '../infrastructure/requests-api';

const publicKeys = {
  themes: (filters: ThemeFilters) => ['public', 'themes', filters] as const,
  theme: (slug: string) => ['public', 'theme', slug] as const,
  related: (slug: string) => ['public', 'related', slug] as const,
  categories: ['public', 'categories'] as const,
  settings: ['public', 'settings'] as const,
};
const retry = (count: number, error: Error) =>
  count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);

export function usePublicThemes(filters: ThemeFilters = {}, enabled = true) {
  return useQuery({
    queryKey: publicKeys.themes(filters),
    queryFn: ({ signal }) => getPublicThemes(filters, signal),
    enabled,
    placeholderData: keepPreviousData,
    retry,
  });
}
export function usePublicTheme(slug: string) {
  return useQuery({
    queryKey: publicKeys.theme(slug),
    queryFn: ({ signal }) => getPublicTheme(slug, signal),
    enabled: Boolean(slug),
    retry,
  });
}
export function useRelatedThemes(slug: string) {
  return useQuery({
    queryKey: publicKeys.related(slug),
    queryFn: ({ signal }) => getRelatedThemes(slug, signal),
    enabled: Boolean(slug),
    retry,
  });
}
export function usePublicCategories() {
  return useQuery({
    queryKey: publicKeys.categories,
    queryFn: ({ signal }) => getPublicCategories(signal),
    staleTime: 5 * 60_000,
    retry,
  });
}
export function usePublicSettings() {
  return useQuery({
    queryKey: publicKeys.settings,
    queryFn: ({ signal }) => getPublicSettings(signal),
    staleTime: 5 * 60_000,
    retry,
  });
}
export function useCreateOrderRequest() {
  return useMutation({ mutationFn: createOrderRequest, retry: false });
}
export function useCreateContactRequest() {
  return useMutation({ mutationFn: createContactRequest, retry: false });
}
