export const ACCESS_TOKEN_COOKIE = 'admin_access_token';
export const ACCESS_TOKEN_STORAGE_KEY = 'webstore.admin.accessToken';
export const DEFAULT_ADMIN_PATH = '/quan-tri/dashboard';

export function safeAdminPath(value?: string | null): string {
  if (!value?.startsWith('/') || /[\\\u0000-\u0020]/.test(value)) {
    return DEFAULT_ADMIN_PATH;
  }

  try {
    const url = new URL(value, 'https://admin.invalid');
    if (
      url.origin === 'https://admin.invalid' &&
      (url.pathname === '/quan-tri' || url.pathname.startsWith('/quan-tri/'))
    ) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    // Use the dashboard for malformed return URLs.
  }

  return DEFAULT_ADMIN_PATH;
}
