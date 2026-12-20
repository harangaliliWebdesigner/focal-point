import { NextResponse } from 'next/server';
import { identify } from '@/lib/server/identity';
import { aiLeft, billingEnabled, ensureMeta, linkDevice, planOf, trialDaysLeft } from '@/lib/server/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The caller's plan: trial days left, AI uses left this week, Plus status. */
export async function GET(req: Request) {
  if (!billingEnabled()) return NextResponse.json({ enabled: false });
  const who = await identify(req);
  if (!who) return NextResponse.json({ error: 'no_identity' }, { status: 401 });
  try {
    const meta = await ensureMeta(who.key);
    return NextResponse.json({
      enabled: true,
      key: who.key,
      plan: planOf(meta),
      trialDaysLeft: trialDaysLeft(meta),
      aiLeft: aiLeft(meta),
      plusUntil: meta.plus?.until ?? null,
    });
  } catch (err: any) {
    console.error('[billing/status]', err?.message);
    return NextResponse.json({ error: 'read_failed' }, { status: 502 });
  }
}

/** Called once after sign-in: the account inherits this device's trial start (the earliest wins). */
export async function POST(req: Request) {
  if (!billingEnabled()) return NextResponse.json({ ok: true });
  const body = await req.json().catch(() => ({}));
  const who = await identify(req);
  const code = String(body?.code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!who || who.kind !== 'account' || !/^[a-z0-9]{12}$/.test(code)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  try {
    await linkDevice(code, who.key);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error('[billing/link]', err?.message);
    return NextResponse.json({ error: 'write_failed' }, { status: 502 });
  }
}
