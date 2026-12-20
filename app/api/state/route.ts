import { get, put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { identify } from '@/lib/server/identity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Per-user progress storage (private Vercel Blob).
 * A signed-in user is keyed by their account (Supabase token → users/u_<id>.json).
 * Otherwise by an anonymous sync code generated on their device (users/<code>.json);
 * that code is a secret: anyone holding it can read/write that progress.
 */

const MAX_BYTES = 256 * 1024;

const path = (key: string) => `users/${key}.json`;

export async function GET(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: 'no_storage' }, { status: 503 });
  const who = await identify(req);
  if (!who) return NextResponse.json({ error: 'bad_code' }, { status: 400 });
  try {
    const res = await get(path(who.key), { access: 'private', useCache: false });
    if (!res || !res.stream) return NextResponse.json({ found: false });
    const text = await new Response(res.stream).text();
    const saved = JSON.parse(text);
    return NextResponse.json({ found: true, updatedAt: saved.updatedAt ?? 0, data: saved.data });
  } catch (err: any) {
    if (err?.name === 'BlobNotFoundError') return NextResponse.json({ found: false });
    console.error('[state] read error', err?.message);
    return NextResponse.json({ error: 'read_failed' }, { status: 502 });
  }
}

async function save(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: 'no_storage' }, { status: 503 });
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }
  const who = await identify(req, body);
  if (!who) return NextResponse.json({ error: 'bad_code' }, { status: 400 });
  if (!body?.data || typeof body.data !== 'object' || body.data.version !== 1) {
    return NextResponse.json({ error: 'bad_data' }, { status: 400 });
  }
  const payload = JSON.stringify({ updatedAt: Number(body.updatedAt) || Date.now(), data: body.data });
  if (payload.length > MAX_BYTES) return NextResponse.json({ error: 'too_large' }, { status: 413 });
  try {
    await put(path(who.key), payload, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
    });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error('[state] write error', err?.message);
    return NextResponse.json({ error: 'write_failed' }, { status: 502 });
  }
}

export const PUT = save;
export const POST = save; // used by navigator.sendBeacon when the page is closing
