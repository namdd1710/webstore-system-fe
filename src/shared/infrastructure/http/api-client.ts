export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() || 'http://localhost:4000/api/v1'
).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.';
    if (error.status === 400 || error.status === 422)
      return 'Thông tin chưa được chấp nhận. Vui lòng kiểm tra lại các trường và thử lại.';
    if (error.status === 404) return 'Nội dung này hiện chưa có hoặc đã được gỡ.';
  }
  return 'Chưa thể kết nối với dịch vụ. Vui lòng thử lại sau ít phút.';
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort(init?.signal?.reason);
  if (init?.signal?.aborted) onAbort();
  else init?.signal?.addEventListener('abort', onAbort, { once: true });
  const timeout = setTimeout(() => controller.abort(), 12_000);
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(`${API_URL}/${path.replace(/^\/+/, '')}`, {
      ...init,
      credentials: init?.credentials ?? 'include',
      headers,
      signal: controller.signal,
    });
    if (!response.ok) {
      const details: unknown = await response.json().catch(() => undefined);
      throw new ApiError(`API request failed (${response.status})`, response.status, details);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
    init?.signal?.removeEventListener('abort', onAbort);
  }
}
