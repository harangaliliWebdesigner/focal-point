import { get, put } from '@vercel/blob';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Per-user progress storage (private Vercel Blob).
 * Each user is identified by an anonymous sync code generated on their device.
 * The code is the only key, so it acts as a secret: anyone holding it can read/write that progress.
 */

const CODE_RE = /^[a-z0-9]{12}$/;
const MAX_BYTES = 256 * 1024;

const path = (code: string) => `users/${code}.json`;

function codeFrom(req: Request, body?: any) {
  const url = new URL(req.url);
  const raw = (body?.code ?? url.searchParams.get('code') ?? '').toString().toLowerCase().replace(/[^a-z0-9]/g, '');
  return CODE_RE.test(raw) ? raw : null;
}

export async function GET(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: 'no_storage' }, { status: 503 });
  const code = codeFrom(req);
  if (!code) return NextResponse.json({ error: 'bad_code' }, { status: 400 });
  try {
    const res = await get(path(code), { access: 'private', useCache: false });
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
  const code = codeFrom(req, body);
  if (!code) return NextResponse.json({ error: 'bad_code' }, { status: 400 });
  if (!body?.data || typeof body.data !== 'object' || body.data.version !== 1) {
    return NextResponse.json({ error: 'bad_data' }, { status: 400 });
  }
  const payload = JSON.stringify({ updatedAt: Number(body.updatedAt) || Date.now(), data: body.data });
  if (payload.length > MAX_BYTES) return NextResponse.json({ error: 'too_large' }, { status: 413 });
  try {
    await put(path(code), payload, {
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
