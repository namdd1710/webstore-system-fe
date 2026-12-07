'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';
import { getAdminThemes, getCatalogCategories } from '../infrastructure/catalog-api';
import { hasPermission, useMe } from './use-me';

export function useAdminThemes(page: number) {
  const { data: me, accessToken } = useMe();
  return useQuery({
    queryKey: ['admin', 'themes', accessToken, page],
    queryFn: ({ signal }) => getAdminThemes(page, signal),
    enabled: Boolean(accessToken) && hasPermission(me, 'theme:read'),
    retry: false,
  });
}

export function useCatalogCategories(publicFallback = false) {
  const { data: me, accessToken } = useMe();
  const admin = hasPermission(me, 'category:manage');
  return useQuery({
    queryKey: ['admin', admin ? 'categories' : 'theme-category-options', accessToken],
    queryFn: ({ signal }) => getCatalogCategories(admin, signal),
    enabled:
      Boolean(accessToken) &&
      (admin ||
        (publicFallback &&
          (hasPermission(me, 'theme:create') || hasPermission(me, 'theme:update')))),
    retry: false,
  });
}

export async function refreshCatalog(queryClient: QueryClient) {
  await Promise.all(
    [
      ['admin', 'themes'],
      ['admin', 'categories'],
      ['admin', 'theme-category-options'],
      ['public', 'themes'],
      ['public', 'theme'],
      ['public', 'related'],
      ['public', 'categories'],
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}
