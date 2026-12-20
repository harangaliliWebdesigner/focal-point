export type RawAction = { title: string; minutes: number };

import { Who, authHeaders } from './sync';

export type DecomposeResult =
  | { ok: true; actions: RawAction[]; local?: boolean; reason?: string }
  | { ok: false; reason: string };

/**
 * Sends the brain-dump to /api/decompose (Claude).
 * If the server can't reach Claude, planning falls back to a simple local split
 * so the user is never blocked. The UI never labels which path was used.
 */
export async function decompose(text: string, mode: 'plan' | 'stuck' = 'plan', context?: string, who?: Who): Promise<DecomposeResult> {
  try {
    const res = await fetch('/api/decompose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(who ? authHeaders(who) : {}) },
      body: JSON.stringify({ text, mode, context, code: who?.code }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data.actions)) return { ok: true, actions: data.actions };
    // This week's free allowance is used up: say so honestly instead of a silent lower-quality split.
    if (res.status === 402) return { ok: false, reason: 'limit' };
    const reason = data?.error || `http_${res.status}`;
    console.warn('[focal-point] decomposition unavailable:', reason);
    if (mode === 'plan') return { ok: true, actions: localSplit(text), local: true, reason };
    return { ok: false, reason };
  } catch (e) {
    console.warn('[focal-point] network error', e);
    if (mode === 'plan') return { ok: true, actions: localSplit(text), local: true, reason: 'network' };
    return { ok: false, reason: 'network' };
  }
}

/** Minimal offline split: lines, commas, " and ", Hebrew " ו" + infinitive. */
export function localSplit(text: string): RawAction[] {
  return text
    .split(/\n|,|;|\.(?=\s|$)|\s+and\s+|\s+(?=ו(?:ל|ל?ה)[֐-׿])/i)
    .map((t) => t.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').replace(/^ו(?=ל)/, '').trim())
    .filter((t) => t.length > 1)
    .slice(0, 30)
    .map((title) => ({ title, minutes: 5 }));
}
