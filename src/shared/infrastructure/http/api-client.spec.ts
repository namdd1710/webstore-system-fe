import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_URL, apiRequest } from './api-client';

describe('API base URL', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it.each([undefined, '', '   '])(
    'uses the backend prefix when the override is %j',
    async (value) => {
      vi.stubEnv('NEXT_PUBLIC_API_URL', value);
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
      vi.stubGlobal('fetch', fetchMock);
      vi.resetModules();

      const { apiRequest: request } = await import('./api-client');
      await request('/themes?limit=9');
      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:4000/api/v1/themes?limit=9',
        expect.any(Object),
      );
    },
  );

  it('honors a configured API prefix and removes surrounding whitespace and trailing slashes', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', '  https://api.example.test/custom/v2///  ');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();

    const { apiRequest: request } = await import('./api-client');
    await request('///settings/public');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.test/custom/v2/settings/public',
      expect.any(Object),
    );
  });
});

describe('apiRequest', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends JSON requests with the configured credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'ok' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest<{ status: string }>('/health')).resolves.toEqual({ status: 'ok' });
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_URL}/health`,
      expect.objectContaining({ credentials: 'include' }),
    );
    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get('Accept')).toBe('application/json');
  });

  it('rejects unsuccessful responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ message: 'service unavailable' }),
      }),
    );

    await expect(apiRequest('/health')).rejects.toThrow('API request failed (503)');
  });
});
