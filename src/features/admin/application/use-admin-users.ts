'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';
import { getRoles } from '../infrastructure/roles-api';
import { getAdminUsers } from '../infrastructure/users-api';
import { hasPermission, useMe } from './use-me';

export function useAdminUsers(enabled = true) {
  const { data: me, accessToken } = useMe();
  return useQuery({
    queryKey: ['admin', 'users', accessToken],
    queryFn: ({ signal }) => getAdminUsers(signal),
    enabled: enabled && Boolean(accessToken) && hasPermission(me, 'user:read'),
    retry: false,
  });
}

export function useUserRoles(enabled = true) {
  const { data: me, accessToken } = useMe();
  return useQuery({
    queryKey: ['admin', 'roles', accessToken],
    queryFn: ({ signal }) => getRoles(signal),
    enabled: enabled && Boolean(accessToken) && hasPermission(me, 'user:read'),
    retry: false,
  });
}

export async function refreshAdminUsers(queryClient: QueryClient) {
  await Promise.all(
    [
      ['admin', 'users'],
      ['admin', 'roles'],
      ['admin', 'me'],
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}
