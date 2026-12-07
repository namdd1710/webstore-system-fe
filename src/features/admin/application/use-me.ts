'use client';

import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AuthApiError, authRequest } from '../infrastructure/auth-api';
import { getAccessToken, subscribeAccessToken } from './auth';

type SlugReference = string | { slug: string };

export interface AdminMe {
  id?: string;
  _id?: string;
  name?: string;
  email: string;
  roles?: SlugReference[];
  roleIds?: SlugReference[];
  permissions?: SlugReference[];
}

function slugOf(value: SlugReference): string {
  return typeof value === 'string' ? value : value.slug;
}

export function hasPermission(me: AdminMe | undefined, permission: string): boolean {
  if (!me) return false;
  const roles = [...(me.roles ?? []), ...(me.roleIds ?? [])].map(slugOf);
  return roles.includes('super_admin') || (me.permissions ?? []).map(slugOf).includes(permission);
}

export function useMe() {
  const accessToken = useSyncExternalStore(subscribeAccessToken, getAccessToken, () => null);
  const query = useQuery({
    queryKey: ['admin', 'me', accessToken],
    queryFn: ({ signal }) => authRequest<AdminMe>('/admin/me', { signal }),
    enabled: Boolean(accessToken),
    retry: (count, error) =>
      !(error instanceof AuthApiError && [401, 403].includes(error.status)) && count < 1,
  });

  return { ...query, accessToken };
}
