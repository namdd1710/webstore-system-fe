'use client';

import { API_URL } from '@/shared/infrastructure/http/api-client';
import { clearAccessToken, getAccessToken } from '../application/auth';

export class AuthApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}

export function authErrorMessage(error: unknown, fallback: string): string {
  return error instanceof AuthApiError ? error.message : fallback;
}

export async function authRequest<T>(
  path: string,
  init: RequestInit = {},
  { authenticated = true }: { authenticated?: boolean } = {},
): Promise<T> {
  const token = authenticated ? getAccessToken() : null;
  if (authenticated && !token) {
    throw new AuthApiError(401, 'Vui lòng đăng nhập để tiếp tục.');
  }

  const headers = new Headers(init.headers);
  if (init.body instanceof FormData) {
    // The browser supplies the multipart boundary for file uploads.
    headers.delete('Content-Type');
  } else if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_URL}/${path.replace(/^\/+/, '')}`, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new AuthApiError(0, 'Không kết nối được máy chủ. Vui lòng thử lại.');
  }

  if (!response.ok) {
    let message =
      response.status === 401
        ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
        : response.status === 403
          ? 'Bạn không có quyền thực hiện thao tác này.'
          : `Yêu cầu thất bại (${response.status}). Vui lòng thử lại.`;

    const body: { message?: unknown } | null = await response.json().catch(() => null);
    if (typeof body?.message === 'string') message = body.message;
    else if (Array.isArray(body?.message)) {
      const messages = body.message.filter((item): item is string => typeof item === 'string');
      if (messages.length) message = messages.join(' ');
    }

    // A late response from an old session must not clear a newer login.
    if (authenticated && response.status === 401 && getAccessToken() === token) {
      clearAccessToken();
    }

    throw new AuthApiError(response.status, message);
  }

  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json();
  return (body && typeof body === 'object' && 'data' in body ? body.data : body) as T;
}
