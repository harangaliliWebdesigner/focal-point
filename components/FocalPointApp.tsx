'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { artworkLabel } from '@/lib/artwork';
import { decompose } from '@/lib/decompose';
import { useNow, useSpeech, useWakeLock } from '@/lib/hooks';
import { DICTS, LANG_KEY, Lang, initialLang } from '@/lib/i18n';
import { PALETTES, Palette, rgba, timerPalette } from '@/lib/palette';
import { freshData, loadData, localDate, rootReducer, saveData, toActions, tomorrowDate } from '@/lib/state';
import { Who, beacon, getCode, pull, push } from '@/lib/sync';
import { googleEnabled, useAuth } from '@/lib/auth';
import { BillingStatus, billingUI, fetchStatus, linkAccount, openCheckout } from '@/lib/billing';
import { AppData, TILE_COUNT } from '@/lib/types';
import ArtworkView from './ArtworkView';
import { getPainting } from '@/lib/paintings';
import { Artwork } from '@/lib/types';
import {
  IconArrow, IconBack, IconCheck, IconClose, IconMenu, IconMic, IconMoon, IconPause, IconPlay, IconRefresh, IconSteps, IconStuck,
} from './Icons';
import Planet, { PlanetStage } from './Planet';
import StepsLayer from './StepsLayer';
import InstallLayer from './InstallLayer';

type Panel = 'main' | 'menu' | 'add' | 'tomorrow' | 'settings' | 'account' | 'plus';
type Busy = null | 'plan' | 'stuck' | 'tomorrow';
type Boot = 'dot' | 'wipe' | 'grow' | 'done';

const IS_DEV = process.env.NODE_ENV !== 'production';
/** Free plan keeps the newest finished artworks on show; Plus keeps the whole collection. Nothing is ever deleted. */
const FREE_COLLECTION = 3;

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/* ───────── small building blocks from the style test ───────── */

function Pill({ label, icon, onClick, tint, disabled, type = 'button' }: {
  label: string; icon: React.ReactNode; onClick?: () => void; tint: string; disabled?: boolean; type?: 'button' | 'submit';
}) {
  return (
    <button type={type} className="pill" onClick={onClick} disabled={disabled}>
      {label}
      <span className="pill-chip" style={{ background: rgba(tint, 0.35) }}>{icon}</span>
    </button>
  );
}

function Ghost({ label, icon, onClick, dark, pressed }: { label: string; icon?: React.ReactNode; onClick?: () => void; dark?: boolean; pressed?: boolean }) {
  return (
    <button type="button" className={`ghost${dark ? ' is-dark' : ''}${pressed ? ' is-live' : ''}`} onClick={onClick} aria-pressed={pressed}>
      {icon}
      {label}
    </button>
  );
}

/** Title, artist and year of a painting, in the current language. */
function PaintingCaption({ artwork, lang, fallback }: { artwork: Artwork; lang: Lang; fallback?: string }) {
  const p = getPainting(artwork.paintingId);
  if (!p) return fallback ? <p className="painting-caption"><span className="painting-meta" dir="ltr">{fallback}</span></p> : null;
  return (
    <p className="painting-caption">
      <span className="painting-title">{p.title[lang]}</span>
      <span className="painting-meta">
        {p.artist[lang]}, {p.circa ? (lang === 'he' ? 'בערך ' : 'c. ') : ''}
        <bdi dir="ltr">{p.year}</bdi>
      </span>
    </p>
  );
}

/* ───────── app ───────── */

export default function FocalPointApp() {
  const [data, dispatch] = useReducer(rootReducer, undefined, () => freshData());
  const [hydrated, setHydrated] = useState(false);
  const [boot, setBoot] = useState<Boot>('dot');
  const [panel, setPanel] = useState<Panel>('main');
  const [busy, setBusy] = useState<Busy>(null);
  const [phase, setPhase] = useState<'idle' | 'done'>('idle');
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  // A full-screen layer fades out first; only then does the planet shrink back to its normal size.
  const [leaving, setLeaving] = useState(false);
  // While the planet shrinks back, texts and menus stay hidden; they appear once it is at its normal size.
  const [settling, setSettling] = useState(false);
  const leave = (after: () => void) => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => {
      after();
      setLeaving(false);
      setSettling(true);
      setTimeout(() => setSettling(false), 1300);
    }, 420);
  };
  const [installed, setInstalled] = useState(false);
  const installPrompt = useRef<any>(null);
  const [canPrompt, setCanPrompt] = useState(false);

  // Home-screen app: register the service worker (production only) and catch the browser's install offer.
  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const onPrompt = (e: Event) => {
      e.preventDefault();
      installPrompt.current = e;
      setCanPrompt(true);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallOpen(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | 'clear' | 'reset'>(null);
  const [tomorrowSaved, setTomorrowSaved] = useState(false);
  const [draft, setDraft] = useState('');
  const [customMin, setCustomMin] = useState('');
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [code, setCode] = useState('');
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [plusReason, setPlusReason] = useState<null | 'limit' | 'trialEnded'>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [lang, setLang] = useState<Lang>('he');
  const t = DICTS[lang];

  useEffect(() => {
    setLang(initialLang());
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = DICTS[lang].dir;
  }, [lang]);
  const switchLang = () => {
    const next: Lang = lang === 'en' ? 'he' : 'en';
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
    openPanel('main');
  };

  const say = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  // ───────── load animation: dot + name → name wipes away → dot grows into the planet
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBoot('done');
      return;
    }
    const t = [
      setTimeout(() => setBoot('wipe'), 1000),
      setTimeout(() => setBoot('grow'), 1750),
      setTimeout(() => setBoot('done'), 3500),
    ];
    return () => t.forEach(clearTimeout);
  }, []);

  // ───────── persistence: local first, then a quiet cloud copy per device
  const dataRef = useRef<AppData>(data);
  dataRef.current = data;
  const whoRef = useRef<Who>({ code: '' });
  const syncReady = useRef(false);
  const syncedAs = useRef('');
  const pending = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    dispatch({ type: 'hydrate', data: loadData() });
    setHydrated(true);
    whoRef.current = { code: getCode() };
  }, []);

  const refreshBilling = useCallback(async () => {
    if (!billingUI) return;
    const st = await fetchStatus(whoRef.current);
    if (!st) return;
    setBilling(st);
    // Once, when the trial has just ended: one calm screen, never mid-task.
    if (st.enabled && st.plan === 'free') {
      try {
        if (!localStorage.getItem('focal-point:trial-ended-seen')) {
          localStorage.setItem('focal-point:trial-ended-seen', '1');
          setPlusReason('trialEnded');
          if (dataRef.current.timer.status === 'idle') setPanel('plus');
        }
      } catch {}
    }
  }, []);

  // Sync as the device until someone signs in, then as their account (newest copy wins either way).
  useEffect(() => {
    if (!hydrated || !auth.ready) return;
    const who: Who = { code: whoRef.current.code || getCode(), token: auth.token };
    whoRef.current = who;
    const as = auth.email ? `account:${auth.email}` : `device:${who.code}`;
    if (syncedAs.current === as) return; // token refreshes don't re-sync
    syncedAs.current = as;
    syncReady.current = false;
    (async () => {
      if (who.token) await linkAccount(who);
      const remote = await pull(who);
      if (remote?.found && (remote.updatedAt || 0) > (dataRef.current.updatedAt || 0)) {
        dispatch({ type: 'hydrate', data: { ...freshData(), ...remote.data, introSeen: true } });
      } else if (remote && (!remote.found || (dataRef.current.updatedAt || 0) > (remote.updatedAt || 0))) {
        await push(who, dataRef.current);
      }
      syncReady.current = true;
      refreshBilling();
    })();
  }, [hydrated, auth.ready, auth.token, auth.email, refreshBilling]);

  useEffect(() => {
    if (!hydrated) return;
    saveData(data);
    if (!syncReady.current) return;
    pending.current = true;
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      pending.current = !(await push(whoRef.current, dataRef.current));
    }, 1500);
  }, [data, hydrated]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden' && pending.current && syncReady.current) beacon(whoRef.current, dataRef.current);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // ───────── timer
  const { timer } = data;
  const running = timer.status === 'running';
  const now = useNow(running);
  const remainingMs =
    timer.status === 'running' && timer.endsAt ? Math.max(0, timer.endsAt - now) : timer.status === 'finished' ? 0 : timer.remainingMs;

  useEffect(() => {
    if (running && remainingMs <= 0) {
      dispatch({ type: 'timerFinish' });
      try {
        navigator.vibrate?.([120, 80, 120]);
      } catch {}
    }
  }, [running, remainingMs]);
  useWakeLock(running);
  useEffect(() => {
    document.title = running ? `${fmt(remainingMs)} · Focal Point` : 'Focal Point';
  }, [running, remainingMs]);

  // ───────── derived
  const seq = data.sequence;
  const current = seq ? seq.actions[seq.index] : null;
  const tomorrowReady = !!data.tomorrow && data.tomorrow.forDate <= localDate() && data.tomorrow.actions.length > 0;
  const fractionLeft = timer.durationMs ? remainingMs / timer.durationMs : 1;
  const firstVisit = hydrated && !data.introSeen;

  // ───────── handlers
  const openPanel = (p: Panel) => {
    setConfirm(null);
    setTomorrowSaved(false);
    setPanel(p);
  };

  const plan = async (target: 'now' | 'tomorrow') => {
    const text = draft.trim();
    if (!text) return;
    setBusy(target === 'now' ? 'plan' : 'tomorrow');
    const res = await decompose(text, 'plan', undefined, whoRef.current);
    setBusy(null);
    if (!res.ok && res.reason === 'limit') return showPlus('limit');
    if (!res.ok || !res.actions.length) return say(t.nothingFound);
    if (res.local && IS_DEV) say(`Dev: Claude unavailable (${res.reason}).`);
    setDraft('');
    const actions = toActions(res.actions);
    if (target === 'now') {
      dispatch({ type: 'addActions', actions });
      setPanel('main');
    } else {
      dispatch({ type: 'saveTomorrow', forDate: tomorrowDate(), actions });
      setTomorrowSaved(true);
    }
  };

  const showPlus = (reason: null | 'limit' | 'trialEnded' = null) => {
    setPlusReason(reason);
    openPanel('plus');
    refreshBilling();
  };

  const checkout = async (plan: 'monthly' | 'yearly') => {
    const key = billing && billing.enabled ? billing.key : whoRef.current.code;
    const ok = await openCheckout(plan, key, auth.email, lang);
    if (!ok) say(t.checkoutUnavailable);
  };

  const markDone = () => {
    if (phase === 'done') return;
    setPhase('done');
    try {
      navigator.vibrate?.(30);
    } catch {}
    setTimeout(() => {
      dispatch({ type: 'complete' });
      setPhase('idle');
    }, 1300);
  };

  const stuck = async () => {
    if (!current) return;
    setBusy('stuck');
    const context = seq ? seq.actions.map((a) => a.title).join(' / ') : undefined;
    const res = await decompose(current.title, 'stuck', context, whoRef.current);
    setBusy(null);
    if (!res.ok && res.reason === 'limit') return showPlus('limit');
    if (!res.ok || res.actions.length < 2) return say(t.stuckFailed);
    dispatch({ type: 'stuck', actions: toActions(res.actions) });
  };

  const speech = useSpeech((txt) => setDraft((prev) => (prev.trim() ? `${prev.trim()} ${txt}` : txt)), t.speech);

  useEffect(() => {
    if (!seq) setStepsOpen(false);
  }, [seq]);

  // ───────── which palette the planet wears
  let palette: Palette = PALETTES.blue;
  if (busy) palette = PALETTES.teal;
  else if (panel === 'settings' || panel === 'account') palette = PALETTES.teal;
  else if (panel === 'plus') palette = PALETTES.violet;
  else if (panel === 'tomorrow') palette = PALETTES.violet;
  else if (panel === 'main' && current) {
    if (phase === 'done') palette = PALETTES.sage;
    else if (timer.status === 'finished') palette = PALETTES.terra;
    else if (timer.status !== 'idle') palette = timerPalette(fractionLeft);
  } else if (panel === 'main' && !current && tomorrowReady) palette = PALETTES.amber;
  // Full-screen layers always sit on the blue planet: its core is what keeps their light text at AA.
  if (data.lastReveal || collectionOpen || (stepsOpen && !!seq)) palette = PALETTES.blue;
  const tint = palette[2];

  const showReveal = !!data.lastReveal;
  const freePlan = !!billing && billing.enabled && billing.plan === 'free';
  const filled = showReveal || collectionOpen || (stepsOpen && !!seq);
  const planetStage: PlanetStage =
    boot === 'dot' || boot === 'wipe' ? 'dot' : filled ? 'fill' : installOpen ? 'away' : 'full';

  const overlay = showReveal || collectionOpen || installOpen || (stepsOpen && !!seq);
  const inFocus = timer.status === 'running' || timer.status === 'paused';

  // ───────── what lives inside the planet
  const renderPlanet = () => {
    if (firstVisit && panel === 'main') {
      return (
        <>
          <div className="kicker logotype">focal point</div>
          <h1 className="title-lg">{t.introTitle}</h1>
          <p className="body">{t.introBody}</p>
        </>
      );
    }

    if (busy) {
      return (
        <>
          <span className="pulse-dot" aria-hidden />
          <p className="body-md" role="status">
            {t.oneMoment}
            <br />
            {busy === 'stuck' ? t.smaller : t.breaking}
          </p>
        </>
      );
    }

    if (panel === 'menu') {
      const items: [string, () => void][] = [];
      if (current) items.push([t.backToFocus, () => openPanel('main')]);
      if (seq && !inFocus) items.push([t.todaysSteps, () => { setStepsOpen(true); openPanel('main'); }]);
      items.push([t.addTasks, () => openPanel('add')]);
      items.push([t.prepareTomorrow, () => openPanel('tomorrow')]);
      items.push([t.artworkCollection, () => { setCollectionOpen(true); openPanel('main'); }]);
      items.push([t.yourPace, () => openPanel('settings')]);
      // One item for account + plan, so the menu stays short enough to sit inside the planet.
      if (auth.enabled) items.push([auth.email ? t.account : t.saveProgress, () => { setLinkSent(false); openPanel('account'); }]);
      else if (billingUI) items.push([t.plusName, () => showPlus(null)]);
      if (!installed) items.push([t.installApp, () => { setInstallOpen(true); openPanel('main'); }]);
      if (current || data.backlog.length)
        items.push(
          confirm === 'clear'
            ? [t.clearAllQ, () => { dispatch({ type: 'clearTasks' }); openPanel('main'); }]
            : [t.startOver, () => setConfirm('clear')],
        );
      items.push([t.switchLang, switchLang]);
      return (
        <nav className="menu" aria-label={t.menu}>
          {items.map(([label, fn], i) => (
            <button key={label} onClick={fn} className={i === 0 ? 'is-first' : ''}>
              {label}
            </button>
          ))}
        </nav>
      );
    }

    if (panel === 'account') {
      if (auth.email) {
        return (
          <>
            <h1 className="title">{t.signedIn}</h1>
            <p className="body" dir="ltr">{auth.email}</p>
            <p className="body">{t.syncedNote}</p>
            {billing?.enabled && billing.plan !== 'plus' && (
              <Pill label={t.plusName} icon={<IconArrow />} tint={tint} onClick={() => showPlus(null)} />
            )}
            <div className="row">
              <Ghost label={t.back} icon={<IconBack />} onClick={() => openPanel('main')} />
              <Ghost label={t.signOut} onClick={() => { auth.signOut(); openPanel('main'); }} />
            </div>
          </>
        );
      }
      if (linkSent) {
        const digits = code.replace(/\D/g, '');
        return (
          <form
            className="capture"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await auth.verifyCode(email.trim(), digits);
              if (ok) setCode('');
              else say(t.codeFailed);
            }}
          >
            <label htmlFor="otp" className="title-md">{t.checkEmail}</label>
            <p className="body">{t.checkEmailBody}</p>
            <input id="otp" className="field field-code" type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" placeholder="••••••" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} />
            <Pill type="submit" label={t.signInCode} icon={<IconArrow />} tint={tint} disabled={digits.length < 6} />
            <div className="row">
              <Ghost label={t.back} icon={<IconBack />} onClick={() => { setLinkSent(false); setCode(''); }} />
            </div>
          </form>
        );
      }
      return (
        <form
          className="capture"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await auth.sendLink(email.trim());
            if (ok) setLinkSent(true);
            else say(t.linkFailed);
          }}
        >
          <label htmlFor="email" className="title-md">{t.saveProgressTitle}</label>
          <p className="body">{t.saveProgressBody}</p>
          <input id="email" className="field" type="email" inputMode="email" autoComplete="email" dir="ltr" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Pill type="submit" label={t.sendLink} icon={<IconArrow />} tint={tint} disabled={!/^\S+@\S+\.\S+$/.test(email.trim())} />
          <div className="row">
            <Ghost label={t.back} icon={<IconBack />} onClick={() => openPanel('main')} />
            {googleEnabled && <Ghost label={t.google} onClick={() => auth.google()} />}
            {billingUI && <Ghost label="Plus" onClick={() => showPlus(null)} />}
          </div>
          <p className="legal-mini"><a href="/terms">{t.terms}</a> · <a href="/privacy">{t.privacy}</a></p>
        </form>
      );
    }

    if (panel === 'plus') {
      const st = billing && billing.enabled ? billing : null;
      if (st?.plan === 'plus') {
        return (
          <>
            <h1 className="title">{t.plusActive}</h1>
            <p className="body">{t.plusActiveBody}</p>
            <div className="row">
              <Ghost label={t.back} icon={<IconBack />} onClick={() => openPanel('main')} />
            </div>
          </>
        );
      }
      const heading = plusReason === 'limit' ? t.limitTitle : plusReason === 'trialEnded' || st?.plan === 'free' ? t.trialEndedTitle : t.plusName;
      return (
        <>
          <h1 className="title">{heading}</h1>
          <p className="body">{st?.plan === 'trial' ? t.trialLeft(st.trialDaysLeft) + ' ' : ''}{t.plusBody}</p>
          <Pill label={t.plusMonthly} icon={<IconArrow />} tint={tint} onClick={() => checkout('monthly')} />
          <div className="row">
            <Ghost label={t.plusYearly} onClick={() => checkout('yearly')} />
            <Ghost label={t.keepFree} onClick={() => openPanel('main')} />
          </div>
          <p className="legal-mini"><a href="/pricing">{t.pricing}</a> · <a href="/terms">{t.terms}</a> · <a href="/refunds">{t.refunds}</a></p>
        </>
      );
    }

    if (panel === 'settings') {
      const opts = [3, 5, 10];
      const isCustom = !opts.includes(data.prefs.minutes);
      return (
        <>
          <h1 className="title">{t.paceTitle}</h1>
          <div className="kicker">{t.paceQ}</div>
          <div className="chips" role="radiogroup" aria-label={t.focusLength}>
            {opts.map((m) => (
              <button key={m} role="radio" aria-checked={data.prefs.minutes === m} className={`chip${data.prefs.minutes === m ? ' is-on' : ''}`} onClick={() => dispatch({ type: 'setMinutes', minutes: m })}>
                {m}′
              </button>
            ))}
            <label className={`chip chip-other${isCustom ? ' is-on' : ''}`}>
              <span className="sr-only">{t.customMin}</span>
              <input
                inputMode="numeric"
                placeholder={isCustom ? `${data.prefs.minutes}′` : t.other}
                value={customMin}
                onChange={(e) => setCustomMin(e.target.value.replace(/\D/g, '').slice(0, 2))}
                onBlur={() => {
                  const n = parseInt(customMin, 10);
                  if (n > 0) dispatch({ type: 'setMinutes', minutes: n });
                  setCustomMin('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
            </label>
          </div>
          <div className="row">
            <Ghost label={t.back} icon={<IconBack />} onClick={() => openPanel('main')} />
            {confirm === 'reset' ? (
              <Ghost label={t.eraseAllQ} icon={<IconRefresh />} onClick={() => { dispatch({ type: 'resetAll' }); openPanel('main'); }} />
            ) : (
              <Ghost label={t.clearMemory} icon={<IconRefresh />} onClick={() => setConfirm('reset')} />
            )}
          </div>
        </>
      );
    }

    if (panel === 'tomorrow' && tomorrowSaved) {
      return (
        <>
          <h1 className="title">{t.tomorrowReadyTitle}</h1>
          <p className="body">{t.tomorrowReadyBody}</p>
          <div className="row">
            <Ghost label={t.back} icon={<IconBack />} onClick={() => openPanel('main')} />
          </div>
        </>
      );
    }

    if (panel === 'add' || panel === 'tomorrow' || (!current && !tomorrowReady)) {
      const isTomorrow = panel === 'tomorrow';
      const heading = isTomorrow ? t.whatTomorrow : panel === 'add' ? t.whatElse : t.whatNeeds;
      return (
        <form
          className="capture"
          onSubmit={(e) => {
            e.preventDefault();
            plan(isTomorrow ? 'tomorrow' : 'now');
          }}
        >
          <label htmlFor="dump" className="title-md">{heading}</label>
          <textarea
            id="dump"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) plan(isTomorrow ? 'tomorrow' : 'now');
            }}
            placeholder={isTomorrow ? t.tomorrowPh : t.nowPh}
            dir="auto"
          />
          <Pill
            type="submit"
            label={isTomorrow ? t.saveTomorrow : panel === 'add' ? t.add : t.toFirstStep}
            icon={isTomorrow ? <IconMoon size={15} /> : <IconArrow />}
            tint={tint}
            disabled={!draft.trim()}
          />
          <div className="row">
            {panel !== 'main' && <Ghost label={t.back} icon={<IconBack />} onClick={() => openPanel('main')} />}
            {speech.supported && <Ghost label={speech.listening ? t.listening : t.voice} icon={<IconMic />} onClick={speech.toggle} pressed={speech.listening} />}
          </div>
        </form>
      );
    }

    if (current) {
      if (phase === 'done') {
        const left = seq!.actions.length - seq!.index - 1;
        return (
          <>
            <span className="done-ring"><IconCheck size={34} /></span>
            <h1 className="title-lg">{t.done}</h1>
            <div className="kicker">{left === 0 ? t.sequenceComplete : t.stepsLeft(left)}</div>
          </>
        );
      }
      const st = timer.status;
      if (st === 'running' || st === 'paused') {
        return (
          <>
            <div className="task-sm" dir="auto">{current.title}</div>
            <div className={`clock${st === 'paused' ? ' is-paused' : ''}`}>{fmt(remainingMs)}</div>
            <Pill label={t.doneIt} icon={<IconCheck />} tint={tint} onClick={markDone} />
            <div className="row">
              {st === 'running' ? (
                <Ghost label={t.pause} icon={<IconPause />} onClick={() => dispatch({ type: 'timerPause' })} />
              ) : (
                <Ghost label={t.resume} icon={<IconPlay size={14} stroke={1.6} />} onClick={() => dispatch({ type: 'timerResume' })} />
              )}
              <Ghost label={t.stuck} icon={<IconStuck />} onClick={stuck} />
            </div>
          </>
        );
      }
      if (st === 'finished') {
        return (
          <>
            <div className="kicker is-solid">{t.timesUp}</div>
            <h1 className="title" dir="auto">{current.title}</h1>
            <Pill label={t.finished} icon={<IconCheck />} tint={tint} onClick={markDone} />
            <div className="row">
              <Ghost label={t.moreMin(data.prefs.minutes)} icon={<IconPlay size={14} stroke={1.6} />} onClick={() => dispatch({ type: 'timerExtend' })} />
              <Ghost label={t.stuck} icon={<IconStuck />} onClick={stuck} />
            </div>
          </>
        );
      }
      return (
        <>
          <div className="kicker">{t.justThis}</div>
          <h1 className="title" dir="auto">{current.title}</h1>
          <Pill label={t.start(data.prefs.minutes)} icon={<IconPlay />} tint={tint} onClick={() => dispatch({ type: 'timerStart' })} />
          <div className="row">
            <Ghost label={t.alreadyDone} icon={<IconCheck size={14} stroke={1.6} />} onClick={markDone} />
            <Ghost label={t.stuck} icon={<IconStuck />} onClick={stuck} />
          </div>
          {/* today's steps: only before a focus interval starts, never while the timer runs */}
          <div className="row row-steps">
            <Ghost label={t.todaysSteps} icon={<IconSteps />} onClick={() => setStepsOpen(true)} />
          </div>
        </>
      );
    }

    // morning: yesterday's plan is ready
    return (
      <>
        <div className="kicker">{t.firstReady}</div>
        <h1 className="title" dir="auto">{data.tomorrow!.actions[0].title}</h1>
        <Pill label={t.letsBegin} icon={<IconPlay />} tint={tint} onClick={() => dispatch({ type: 'activateTomorrow' })} />
      </>
    );
  };

  const contentKey = `${firstVisit}-${panel}-${busy ?? ''}-${current?.id ?? 'none'}-${phase}-${timer.status === 'idle' ? 'i' : timer.status === 'finished' ? 'f' : 'r'}-${tomorrowSaved}-${confirm}`;
  const ready = boot === 'done' && hydrated;
  const showDots = panel === 'main' && !busy && !overlay && seq && current;

  return (
    <div
      className={`app${ready ? ' is-ready' : ''}${planetStage === 'fill' ? ' is-filled' : ''}${settling ? ' is-settling' : ''}`}
      style={{ '--p1': palette[0], '--p2': palette[1], '--p3': palette[2] } as React.CSSProperties}
    >
      <svg className="grain" aria-hidden>
        <filter id="grain-f">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain-f)" />
      </svg>

      {/* load animation: the name beside the point, wiped away left → right */}
      <div className={`boot-name logotype${boot !== 'dot' ? ' is-wiped' : ''}`} aria-hidden={boot !== 'dot'}>
        focal point
      </div>

      <header className="top">
        {!firstVisit ? (
          <button className="brand logotype" onClick={() => openPanel('main')} aria-label={t.brandAria}>
            <span className="brand-dot" />
            focal point
          </button>
        ) : (
          <span />
        )}
        <button
          className={`menu-btn${panel === 'menu' ? ' is-on' : ''}`}
          aria-label={panel === 'menu' ? t.closeMenu : t.menu}
          aria-expanded={panel === 'menu'}
          onClick={() => openPanel(panel === 'menu' ? 'main' : 'menu')}
          disabled={!!busy}
        >
          {panel === 'menu' ? <IconClose /> : <IconMenu />}
        </button>
      </header>


      <Planet
        palette={palette}
        stage={planetStage}
        dial={
          panel === 'main' && current && phase === 'idle' && timer.status === 'idle' && !busy && !overlay
            ? { minutes: data.prefs.minutes, onChange: (m) => dispatch({ type: 'setMinutes', minutes: m }), label: t.dialLabel, unit: t.minUnit }
            : null
        }
        ring={panel === 'main' && current && phase === 'idle' && (timer.status === 'running' || timer.status === 'paused') ? fractionLeft : null}>
        {hydrated && (
          <div className="swap" key={contentKey}>
            {renderPlanet()}
          </div>
        )}
      </Planet>

      {showDots && (
        (() => {
          const inner = (
            <>
              <span className="dots-label">{t.of(Math.min(seq!.index + 1 + (phase === 'done' ? 1 : 0), seq!.actions.length), seq!.actions.length)}</span>
              {seq!.actions.map((a, i) => (
                <span key={a.id} className={`dot${i <= seq!.index + (phase === 'done' ? 1 : 0) ? ' is-on' : ''}`} />
              ))}
            </>
          );
          // Outside a focus interval the progress dots open today's steps; during focus they are just a cue.
          return inFocus || phase === 'done' ? (
            <div className="dots" aria-label={t.stepOf(seq!.index + 1, seq!.actions.length)}>{inner}</div>
          ) : (
            <button type="button" className="dots" aria-label={`${t.stepOf(seq!.index + 1, seq!.actions.length)} · ${t.todaysSteps}`} onClick={() => setStepsOpen(true)}>
              {inner}
            </button>
          );
        })()
      )}

      {firstVisit && panel === 'main' && (
        <div className="below">
          <Pill label={t.begin} icon={<IconArrow />} tint={PALETTES.blue[2]} onClick={() => dispatch({ type: 'introSeen' })} />
        </div>
      )}

      {!firstVisit && !overlay && panel === 'main' && !busy && !current && !tomorrowReady && (
        <div className="bottom-link">
          <Ghost label={t.prepareTomorrow} icon={<IconMoon />} dark onClick={() => openPanel('tomorrow')} />
        </div>
      )}

      {data.lastReveal && (
        <section className={`layer reveal on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="reveal-title">
          <div className="layer-head">
            <div className="eyebrow" dir="ltr">{artworkLabel(data.lastReveal.artwork.number)} · {data.lastReveal.artwork.revealed.length} / {TILE_COUNT}</div>
            <h1 id="reveal-title" className="layer-title">{data.lastReveal.completed ? t.artworkComplete : t.streakComplete}</h1>
            <p className="layer-sub">{data.lastReveal.completed ? t.completeSub : t.revealSub}</p>
          </div>
          <div className="reveal-art">
            <ArtworkView
              artwork={data.lastReveal.artwork}
              animateTiles={data.lastReveal.newTiles}
              width={Math.min(window.innerWidth - 32, 560)}
              height={Math.max(220, Math.min(window.innerHeight * 0.5, 560))}
            />
          </div>
          <PaintingCaption artwork={data.lastReveal.artwork} lang={lang} />
          <div className="reveal-cta">
            <Pill
              label={data.sequence ? t.nextPoint : t.whatElseBtn}
              icon={<IconArrow />}
              tint={PALETTES.blue[2]}
              onClick={() =>
                leave(() => {
                  dispatch({ type: 'clearReveal' });
                  setPanel('main');
                })
              }
            />
          </div>
        </section>
      )}

      {stepsOpen && seq && (
        <StepsLayer
          t={t}
          sequence={seq}
          laterCount={data.backlog.length}
          onReorder={(ids) => dispatch({ type: 'reorder', ids })}
          onEdit={(id, title) => dispatch({ type: 'editAction', id, title })}
          onDelete={(id) => dispatch({ type: 'deleteAction', id })}
          onClose={() => leave(() => setStepsOpen(false))}
          leaving={leaving}
        />
      )}

      {installOpen && (
        <InstallLayer
          t={t}
          canPrompt={canPrompt}
          onPrompt={async () => {
            const p = installPrompt.current;
            if (!p) return;
            p.prompt();
            await p.userChoice.catch(() => null);
            installPrompt.current = null;
            setCanPrompt(false);
          }}
          onClose={() => setInstallOpen(false)}
        />
      )}

      {collectionOpen && (
        <section className={`layer collection on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="col-title">
          <div className="layer-head">
            <div className="eyebrow">{t.streaksDone(data.streaksDone ?? 0)}</div>
            <h1 id="col-title" className="layer-title">{t.collection}</h1>
            <p className="layer-sub">{t.collectionSub}</p>
          </div>
          <div className="gallery-current">
            <ArtworkView artwork={data.artwork} width={Math.min(window.innerWidth - 64, 360)} height={300} />
            <p className="layer-sub">
              {t.inProgress} · <span dir="ltr">{data.artwork.revealed.length} / {TILE_COUNT}</span>
            </p>
          </div>
          {data.collection.length > 0 ? (
            <ul className="gallery-grid">
              {(freePlan ? data.collection.slice(0, FREE_COLLECTION) : data.collection).map((a) => (
                <li key={a.id}>
                  <ArtworkView artwork={a} width={150} height={170} />
                  <PaintingCaption artwork={a} lang={lang} fallback={artworkLabel(a.number)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="layer-sub col-empty">{t.collectionEmpty}</p>
          )}
          {freePlan && data.collection.length > FREE_COLLECTION && (
            <p className="layer-sub col-empty">
              <button type="button" className="text-link" onClick={() => { setCollectionOpen(false); showPlus(null); }}>
                {t.collectionPlus(data.collection.length - FREE_COLLECTION)}
              </button>
            </p>
          )}
          <div className="reveal-cta">
            <Pill label={t.backToFocus} icon={<IconArrow />} tint={PALETTES.blue[2]} onClick={() => leave(() => setCollectionOpen(false))} />
          </div>
        </section>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
