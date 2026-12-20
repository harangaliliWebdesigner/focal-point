'use client';
/**
 * Focal Point Plus. Draft: everything here stays dormant until NEXT_PUBLIC_BILLING_ENABLED=true,
 * and checkout runs against Paddle's sandbox until NEXT_PUBLIC_PADDLE_ENV=production.
 */
import { Who, authHeaders } from './sync';

export const billingUI = process.env.NEXT_PUBLIC_BILLING_ENABLED === 'true';
const PADDLE_TOKEN = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN || '';
const PADDLE_ENV = process.env.NEXT_PUBLIC_PADDLE_ENV === 'production' ? 'production' : 'sandbox';
export const PRICE_IDS = {
  monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_MONTHLY || 'pri_PLACEHOLDER_MONTHLY',
  yearly: process.env.NEXT_PUBLIC_PADDLE_PRICE_YEARLY || 'pri_PLACEHOLDER_YEARLY',
};

export type BillingStatus =
  | { enabled: false }
  | { enabled: true; key: string; plan: 'trial' | 'plus' | 'free'; trialDaysLeft: number; aiLeft: number; plusUntil: number | null };

export async function fetchStatus(who: Who): Promise<BillingStatus | null> {
  if (!billingUI) return { enabled: false };
  try {
    const res = await fetch('/api/billing/status', { headers: authHeaders(who), cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as BillingStatus;
  } catch {
    return null;
  }
}

export async function linkAccount(who: Who) {
  if (!billingUI || !who.token) return;
  try {
    await fetch('/api/billing/status', { method: 'POST', headers: { ...authHeaders(who), 'Content-Type': 'application/json' }, body: JSON.stringify({ code: who.code }) });
  } catch {}
}

declare global {
  interface Window {
    Paddle?: any;
  }
}

let paddleReady: Promise<any> | null = null;
function loadPaddle(): Promise<any> {
  if (paddleReady) return paddleReady;
  paddleReady = new Promise((resolve, reject) => {
    if (window.Paddle) return resolve(window.Paddle);
    const s = document.createElement('script');
    s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
    s.async = true;
    s.onload = () => {
      try {
        if (PADDLE_ENV === 'sandbox') window.Paddle.Environment.set('sandbox');
        window.Paddle.Initialize({ token: PADDLE_TOKEN });
        resolve(window.Paddle);
      } catch (e) {
        reject(e);
      }
    };
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return paddleReady;
}

/** Opens Paddle's overlay checkout. customData.key ties the subscription to this account or device. */
export async function openCheckout(plan: 'monthly' | 'yearly', key: string, email?: string | null, locale?: string): Promise<boolean> {
  if (!billingUI || !PADDLE_TOKEN) return false;
  try {
    const Paddle = await loadPaddle();
    Paddle.Checkout.open({
      items: [{ priceId: PRICE_IDS[plan], quantity: 1 }],
      customData: { key },
      customer: email ? { email } : undefined,
      settings: { displayMode: 'overlay', theme: 'light', locale: locale === 'he' ? 'he' : 'en' },
    });
    return true;
  } catch (e) {
    console.warn('[billing] checkout unavailable', e);
    return false;
  }
}
