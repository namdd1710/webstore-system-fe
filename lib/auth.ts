'use client';

import { ACCESS_TOKEN_COOKIE, ACCESS_TOKEN_STORAGE_KEY } from './auth-config';

const AUTH_CHANGED = 'webstore:admin-auth-changed';
let memoryToken: string | null | undefined;

function cookieToken(): string | null {
  const value = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${ACCESS_TOKEN_COOKIE}=`))
    ?.slice(ACCESS_TOKEN_COOKIE.length + 1);

  return value ? decodeURIComponent(value) : null;
}

function syncAccessCookie(token: string | null) {
  let maxAge = token ? 15 * 60 : 0;

  if (token) {
    try {
      const payload: { exp?: number } = JSON.parse(
        atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
      );
      if (typeof payload.exp === 'number') {
        maxAge = Math.max(0, Math.floor(payload.exp - Date.now() / 1000));
      }
    } catch {
      // Opaque access tokens use the brief's 15-minute lifetime.
    }
  }

  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  // This cookie lets Next middleware see the browser's access token. The API
  // validates the bearer token; the backend owns its separate HttpOnly refresh cookie.
  document.cookie = `${ACCESS_TOKEN_COOKIE}=${token ? encodeURIComponent(token) : ''}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  if (memoryToken !== undefined) return memoryToken;

  try {
    memoryToken = window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) || cookieToken();
  } catch {
    memoryToken = cookieToken();
  }

  return memoryToken;
}

export function setAccessToken(token: string | null) {
  memoryToken = token;

  try {
    if (token) window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {
    // The in-memory session and cookie still work if browser storage is blocked.
  }

  syncAccessCookie(token);
  window.dispatchEvent(new Event(AUTH_CHANGED));
}

export function clearAccessToken() {
  setAccessToken(null);
}

export function subscribeAccessToken(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === ACCESS_TOKEN_STORAGE_KEY || event.key === null) {
      memoryToken = event.key === null ? null : event.newValue;
      syncAccessCookie(memoryToken);
      listener();
    }
  };

  window.addEventListener(AUTH_CHANGED, listener);
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener(AUTH_CHANGED, listener);
    window.removeEventListener('storage', onStorage);
  };
}
