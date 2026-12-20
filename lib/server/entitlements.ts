import { get, put } from '@vercel/blob';

/**
 * Trial, plan and AI-usage bookkeeping, kept on the server (private Vercel Blob, meta/<key>.json),
 * so it can't be reset from the browser. Only enforced when BILLING_ENABLED=true.
 */

export const TRIAL_DAYS = 14;
export const FREE_AI_PER_WEEK = 3;

export type Meta = {
  trialStartedAt: number;
  ai: { week: string; count: number };
  plus?: { status: 'active' | 'trialing' | 'past_due' | 'canceled'; subscriptionId?: string; until?: number; customerId?: string };
};

export type Plan = 'trial' | 'plus' | 'free';

export const billingEnabled = () => process.env.BILLING_ENABLED === 'true' && !!process.env.BLOB_READ_WRITE_TOKEN;

const metaPath = (key: string) => `meta/${key}.json`;

/** ISO-like week id, e.g. 2026-W51 (UTC). */
export function weekId(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const wk = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(wk).padStart(2, '0')}`;
}

export async function readMeta(key: string): Promise<Meta | null> {
  try {
    const res = await get(metaPath(key), { access: 'private', useCache: false });
    if (!res || !res.stream) return null;
    return JSON.parse(await new Response(res.stream).text()) as Meta;
  } catch (err: any) {
    if (err?.name === 'BlobNotFoundError') return null;
    throw err;
  }
}

export async function writeMeta(key: string, meta: Meta) {
  await put(metaPath(key), JSON.stringify(meta), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

/** Reads the caller's record, starting the free trial on first contact. */
export async function ensureMeta(key: string): Promise<Meta> {
  const existing = await readMeta(key);
  if (existing) return existing;
  const meta: Meta = { trialStartedAt: Date.now(), ai: { week: weekId(), count: 0 } };
  await writeMeta(key, meta);
  return meta;
}

export function planOf(meta: Meta, now = Date.now()): Plan {
  const p = meta.plus;
  if (p && (p.status === 'active' || p.status === 'trialing' || p.status === 'past_due')) return 'plus';
  if (p && p.status === 'canceled' && p.until && p.until > now) return 'plus'; // paid until the period ends
  if (now - meta.trialStartedAt < TRIAL_DAYS * 86400000) return 'trial';
  return 'free';
}

export function trialDaysLeft(meta: Meta, now = Date.now()) {
  return Math.max(0, Math.ceil((meta.trialStartedAt + TRIAL_DAYS * 86400000 - now) / 86400000));
}

export function aiLeft(meta: Meta) {
  const count = meta.ai.week === weekId() ? meta.ai.count : 0;
  return Math.max(0, FREE_AI_PER_WEEK - count);
}

/** Counts one AI use. Returns false when a free user has used this week's allowance. */
export async function spendAI(key: string): Promise<{ ok: boolean; meta: Meta; plan: Plan }> {
  const meta = await ensureMeta(key);
  const plan = planOf(meta);
  if (plan !== 'free') return { ok: true, meta, plan };
  const week = weekId();
  const count = meta.ai.week === week ? meta.ai.count : 0;
  if (count >= FREE_AI_PER_WEEK) return { ok: false, meta, plan };
  const next = { ...meta, ai: { week, count: count + 1 } };
  await writeMeta(key, next);
  return { ok: true, meta: next, plan };
}

/** When a device signs in, the account keeps the earliest trial start and any subscription. */
export async function linkDevice(deviceKey: string, accountKey: string) {
  const [dev, acc] = await Promise.all([readMeta(deviceKey), readMeta(accountKey)]);
  if (!dev) return;
  const merged: Meta = acc
    ? { ...acc, trialStartedAt: Math.min(acc.trialStartedAt, dev.trialStartedAt), plus: acc.plus ?? dev.plus }
    : dev;
  await writeMeta(accountKey, merged);
}
