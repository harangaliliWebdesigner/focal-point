'use client';
import { useEffect, useState } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';

/**
 * Accounts (Supabase Auth): email magic link or Google, no passwords.
 * Entirely optional: without NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY the app
 * works signed-out on one device, exactly as before.
 */
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const authEnabled = !!(URL_ && ANON);

let client: Promise<SupabaseClient> | null = null;
/** Loaded only when accounts are configured, so the signed-out app stays light. */
export function supabase(): Promise<SupabaseClient> | null {
  if (!authEnabled) return null;
  if (!client)
    client = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(URL_!, ANON!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } }),
    );
  return client;
}

export type AuthState = {
  enabled: boolean;
  ready: boolean;
  email: string | null;
  token: string | null;
  sendLink: (email: string) => Promise<boolean>;
  google: () => Promise<void>;
  signOut: () => Promise<void>;
};

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!authEnabled);

  useEffect(() => {
    const p = supabase();
    if (!p) return;
    let unsub = () => {};
    let alive = true;
    p.then((sb) => {
      if (!alive) return;
      sb.auth.getSession().then(({ data }) => {
        setSession(data.session);
        setReady(true);
      });
      const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
      unsub = () => data.subscription.unsubscribe();
    }).catch(() => setReady(true));
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;

  return {
    enabled: authEnabled,
    ready,
    email: session?.user?.email ?? null,
    token: session?.access_token ?? null,
    sendLink: async (email) => {
      const sb = await supabase();
      if (!sb) return false;
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
      return !error;
    },
    google: async () => {
      await (await supabase())?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    },
    signOut: async () => {
      await (await supabase())?.auth.signOut();
    },
  };
}
