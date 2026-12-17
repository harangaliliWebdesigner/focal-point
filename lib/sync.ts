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

export async function pull(code: string): Promise<Remote | null> {
  try {
    const res = await fetch(`/api/state?code=${encodeURIComponent(code)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as Remote;
  } catch {
    return null;
  }
}

export async function push(code: string, data: AppData): Promise<boolean> {
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, updatedAt: data.updatedAt ?? Date.now(), data }),
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function beacon(code: string, data: AppData) {
  try {
    const blob = new Blob([JSON.stringify({ code, updatedAt: data.updatedAt ?? Date.now(), data })], { type: 'application/json' });
    navigator.sendBeacon?.('/api/state', blob);
  } catch {}
}
