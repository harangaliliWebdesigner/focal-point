import { createHmac, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { Meta, ensureMeta, writeMeta } from '@/lib/server/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Paddle Billing webhook (sandbox until a real account is connected).
 * Paddle signs `${ts}:${rawBody}` with the endpoint's secret (header: Paddle-Signature: ts=…;h1=…).
 * The checkout passes customData.key (the account or device key), which is how a payment finds its user.
 */
function verify(raw: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(';').map((p) => p.split('=') as [string, string]));
  const ts = parts.ts, h1 = parts.h1;
  if (!ts || !h1) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false; // replay window: 5 minutes
  const expected = createHmac('sha256', secret).update(`${ts}:${raw}`).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(h1, 'hex'));
  } catch {
    return false;
  }
}

const KEY_RE = /^(u_[a-zA-Z0-9-]+|[a-z0-9]{12})$/;

export async function POST(req: Request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret || !process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const raw = await req.text();
  if (!verify(raw, req.headers.get('paddle-signature'), secret)) return NextResponse.json({ error: 'bad_signature' }, { status: 401 });

  let evt: any;
  try {
    evt = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 });
  }
  const type: string = evt?.event_type || '';
  if (!type.startsWith('subscription.')) return NextResponse.json({ ok: true, ignored: type });

  const d = evt.data || {};
  const key = String(d.custom_data?.key || '');
  if (!KEY_RE.test(key)) {
    console.warn('[paddle] subscription event without a usable customData.key', d.id);
    return NextResponse.json({ ok: true, ignored: 'no_key' });
  }

  const raw_status: string = d.status || '';
  const status: NonNullable<Meta['plus']>['status'] =
    raw_status === 'active' ? 'active' : raw_status === 'trialing' ? 'trialing' : raw_status === 'past_due' ? 'past_due' : 'canceled';
  const ends = d.current_billing_period?.ends_at || d.scheduled_change?.effective_at;
  const until = ends ? Date.parse(ends) : undefined;

  try {
    const meta = await ensureMeta(key);
    await writeMeta(key, { ...meta, plus: { status, subscriptionId: d.id, customerId: d.customer_id, until } });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error('[paddle] write error', err?.message);
    return NextResponse.json({ error: 'write_failed' }, { status: 502 }); // Paddle retries on non-2xx
  }
}
