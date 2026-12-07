'use client';

import { useQuery } from '@tanstack/react-query';
import { getAuditLogs } from '../infrastructure/audit-api';
import { hasPermission, useMe } from './use-me';

export function useAdminAuditLogs(page: number) {
  const { data: me, accessToken } = useMe();

  return useQuery({
    queryKey: ['admin', 'audit-logs', accessToken, page],
    queryFn: ({ signal }) => getAuditLogs(page, signal),
    enabled: Boolean(accessToken) && hasPermission(me, 'audit:read'),
    retry: false,
  });
}
