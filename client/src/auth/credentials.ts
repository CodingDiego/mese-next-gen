import type { LoginCredentials } from '../types';

const STORAGE_KEY = 'MESE_login';

export const DEFAULT_LOGIN_USER = 'admin';
export const DEFAULT_LOGIN_PASSWORD = 'echopen';

export async function hashClientPasswordToken(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode('MESE-Next'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(password));
  return Array.from(new Uint8Array(sig), (byte: number) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function saveLogin(credentials: LoginCredentials): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
}

export function loadSavedLogin(): LoginCredentials | null {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;
  try {
    const creds = JSON.parse(saved) as Partial<LoginCredentials>;
    if (creds.user && creds.password) {
      return { user: creds.user, password: creds.password.toLowerCase() };
    }
  } catch {
    clearSavedLogin();
  }
  return null;
}

export function clearSavedLogin(): void {
  localStorage.removeItem(STORAGE_KEY);
}
