import { AppData } from './types';

const CODE_KEY = 'focal-point:code';
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes (i, l, o, 0, 1)

export function newCode() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function getCode(): string {
  try {
    let c = localStorage.getItem(CODE_KEY);
    if (!c || !/^[a-z0-9]{12}$/.test(c)) {
      c = newCode();
      localStorage.setItem(CODE_KEY, c);
    }
    return c;
  } catch {
    return newCode();
  }
}

export function setCode(code: string) {
  try {
    localStorage.setItem(CODE_KEY, code);
  } catch {}
}

export const normalizeCode = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9]/g, '');
export const formatCode = (c: string) => c.replace(/(.{4})(?=.)/g, '$1-');

export type Remote = { found: false } | { found: true; updatedAt: number; data: AppData };

/** Who we sync as: always the device code; plus the account token once signed in (the account wins). */
export type Who = { code: string; token?: string | null };

export const authHeaders = (who: Who): Record<string, string> =>
  who.token ? { Authorization: `Bearer ${who.token}` } : { 'x-focal-code': who.code };

export async function pull(who: Who): Promise<Remote | null> {
  try {
    const res = await fetch(`/api/state?code=${encodeURIComponent(who.code)}`, { cache: 'no-store', headers: authHeaders(who) });
    if (!res.ok) return null;
    return (await res.json()) as Remote;
  } catch {
    return null;
  }
}

export async function push(who: Who, data: AppData): Promise<boolean> {
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders(who) },
      body: JSON.stringify({ code: who.code, updatedAt: data.updatedAt ?? Date.now(), data }),
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function beacon(who: Who, data: AppData) {
  try {
    // sendBeacon can't set headers, so a signed-in user's token rides in the body.
    const blob = new Blob([JSON.stringify({ code: who.code, token: who.token || undefined, updatedAt: data.updatedAt ?? Date.now(), data })], { type: 'application/json' });
    navigator.sendBeacon?.('/api/state', blob);
  } catch {}
}
