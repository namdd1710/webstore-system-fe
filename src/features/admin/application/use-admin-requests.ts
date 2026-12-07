'use client';

import { useQuery } from '@tanstack/react-query';
import {
  getAdminOrderRequest,
  getAdminRequests,
  type RequestFilters,
} from '../infrastructure/requests-api';
import { requestPermission, type RequestKind } from './request-form-schemas';
import { hasPermission, useMe } from './use-me';

export function adminRequestsKey(accessToken: string | null, kind: RequestKind) {
  return ['admin', 'requests', accessToken, kind] as const;
}

export function useAdminRequests(kind: RequestKind, filters: RequestFilters) {
  const { data: me, accessToken } = useMe();
  return useQuery({
    queryKey: [...adminRequestsKey(accessToken, kind), 'list', filters],
    queryFn: ({ signal }) => getAdminRequests(kind, filters, signal),
    enabled: Boolean(accessToken) && hasPermission(me, requestPermission(kind, 'read')),
    retry: false,
  });
}

export function useAdminOrderRequest(id: string | undefined) {
  const { data: me, accessToken } = useMe();
  return useQuery({
    queryKey: [...adminRequestsKey(accessToken, 'order'), 'detail', id],
    queryFn: ({ signal }) => getAdminOrderRequest(id!, signal),
    enabled: Boolean(id && accessToken) && hasPermission(me, 'order_request:read'),
    staleTime: 0,
    // Fetch on opening, but keep an in-progress form intact when the network reconnects.
    refetchOnReconnect: false,
    retry: false,
  });
}
