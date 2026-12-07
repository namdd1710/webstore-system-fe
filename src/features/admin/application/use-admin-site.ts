'use client';

import { useQuery } from '@tanstack/react-query';
import { getDashboardStats } from '../infrastructure/dashboard-api';
import { getAdminSettings } from '../infrastructure/settings-api';
import { hasPermission, useMe } from './use-me';

export const adminSettingsKey = (accessToken: string | null) =>
  ['admin', 'settings', accessToken] as const;

export function useDashboardStats() {
  const { data: me, accessToken } = useMe();
  return useQuery({
    queryKey: ['admin', 'dashboard', accessToken],
    queryFn: ({ signal }) => getDashboardStats(signal),
    enabled: Boolean(accessToken) && hasPermission(me, 'dashboard:read'),
    retry: false,
  });
}

export function useAdminSettings() {
  const { data: me, accessToken } = useMe();
  return useQuery({
    queryKey: adminSettingsKey(accessToken),
    queryFn: ({ signal }) => getAdminSettings(signal),
    enabled: Boolean(accessToken) && hasPermission(me, 'setting:manage'),
    retry: false,
  });
}
