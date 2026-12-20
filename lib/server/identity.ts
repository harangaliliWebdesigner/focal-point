/**
 * Who is calling: a signed-in account (Supabase access token) or an anonymous device (sync code).
 * Returns a storage key: `u_<userId>` for accounts, the bare 12-char code for anonymous devices
 * (so existing saved progress under users/<code>.json keeps working).
 */
const CODE_RE = /^[a-z0-9]{12}$/;

export type Identity = { key: string; kind: 'account' | 'device'; email?: string };

export async function userFromToken(token: string): Promise<{ id: string; email?: string } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon || !token) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anon, Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const u = await res.json();
    return u?.id ? { id: String(u.id), email: u.email } : null;
  } catch {
    return null;
  }
}

export async function identify(req: Request, body?: any): Promise<Identity | null> {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : typeof body?.token === 'string' ? body.token : '';
  if (token) {
    const u = await userFromToken(token);
    if (u) return { key: `u_${u.id.replace(/[^a-zA-Z0-9-]/g, '')}`, kind: 'account', email: u.email };
    return null; // a bad token is an error, never a silent fallback to another identity
  }
  const url = new URL(req.url);
  const raw = (body?.code ?? url.searchParams.get('code') ?? req.headers.get('x-focal-code') ?? '')
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return CODE_RE.test(raw) ? { key: raw, kind: 'device' } : null;
}
