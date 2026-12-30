'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { artworkLabel } from '@/lib/artwork';
import { decompose } from '@/lib/decompose';
import { useNow, useSpeech, useWakeLock } from '@/lib/hooks';
import { DICTS, LANG_KEY, Lang, initialLang } from '@/lib/i18n';
import { PALETTES, Palette, rgba, timerPalette } from '@/lib/palette';
import { freshData, loadData, planDue, rootReducer, saveData, toActions, tomorrowDate } from '@/lib/state';
import { Who, beacon, getCode, pull, push } from '@/lib/sync';
import { useAuth } from '@/lib/auth';
import { BillingStatus, billingUI, fetchStatus, linkAccount, openCheckout } from '@/lib/billing';
import { AppData, TILE_COUNT } from '@/lib/types';
import ArtworkView from './ArtworkView';
import { getPainting } from '@/lib/paintings';
import { Artwork } from '@/lib/types';
import {
  IconArrow, IconBack, IconCheck, IconClose, IconMenu, IconMic, IconMoon, IconPause, IconPlay, IconRefresh, IconSteps, IconStuck,
} from './Icons';
import Planet, { PlanetStage } from './Planet';
import { WheelButton, useFlash } from './Wheel';
import CaptureField from './CaptureField';
import { DEG_PER_MINUTE, MINUTE_STEPS } from '@/lib/dial';
import LaterLayer from './LaterLayer';
import {
  WIconBack, WIconDone, WIconFocus, WIconGo, WIconLater, WIconMenu, WIconNext, WIconPause, WIconPlay, WIconSkip, WIconTasks, WIconVoice,
  BIconAccount, BIconAdd, BIconClear, BIconComing, BIconFocus, BIconGallery, BIconInstall, BIconLang, BIconLater, BIconPace, BIconSplit, BIconSteps,
} from './Icons';
import ComingUpLayer from './ComingUpLayer';
import WelcomeLayer from './WelcomeLayer';
import StepsLayer from './StepsLayer';
import InstallLayer from './InstallLayer';

type Panel = 'main' | 'menu' | 'add' | 'tomorrow' | 'planned' | 'settings' | 'account' | 'plus';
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
    <button type={type} className="pill has-chip" onClick={onClick} disabled={disabled}>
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
  const [helpOpen, setHelpOpen] = useState(false);
  const [editPlanId, setEditPlanId] = useState<string | null>(null);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  // A full-screen layer fades out first; only then does the planet shrink back to its normal size.
  const [leaving, setLeaving] = useState(false);
  // While the planet shrinks back, texts and menus stay hidden; they appear once it is at its normal size.
  const [settling, setSettling] = useState(false);
  // On wider screens the full-screen colour fades away to the paper instead, and the planet
  // grows back from a small point in its place (shrinking a planet that big looks heavy there).
  const [regrow, setRegrow] = useState<null | 'out' | 'seed' | 'point'>(null);
  const leave = (after: () => void) => {
    if (leaving) return;
    setLeaving(true);
    const wide = window.matchMedia('(min-width: 700px)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (wide) {
      // the layer fades and the colour dims back first, then the planet fades to paper
      setTimeout(() => setRegrow('out'), 400);
      setTimeout(() => {
        after();
        setLeaving(false);
        setRegrow('seed');
        setSettling(true);
        // the small point appears, rests a moment, then grows; texts and icons wait until it is full size
        requestAnimationFrame(() => requestAnimationFrame(() => setRegrow('point')));
        setTimeout(() => setRegrow(null), 900);
        setTimeout(() => setSettling(false), 900 + 1800);
      }, 400 + 520);
      return;
    }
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
    // Installed app on a computer: open as a phone-sized window, placed at about 4 o'clock on the screen.
    if (
      window.matchMedia('(display-mode: standalone)').matches &&
      window.matchMedia('(pointer: fine)').matches &&
      screen.availWidth >= 900 &&
      !sessionStorage.getItem('focal-point:placed')
    ) {
      sessionStorage.setItem('focal-point:placed', '1');
      const h = Math.min(880, Math.round(screen.availHeight * 0.86));
      const w = Math.round(h * (390 / 844));
      const left = (screen as any).availLeft ?? 0;
      const top = (screen as any).availTop ?? 0;
      const x = left + Math.round(screen.availWidth * 0.5 + screen.availWidth * 0.43 * Math.cos(Math.PI / 6) - w / 2);
      const y = top + Math.round(screen.availHeight * 0.5 + screen.availHeight * 0.43 * Math.sin(Math.PI / 6) - h / 2);
      try {
        window.resizeTo(w, h);
        window.moveTo(Math.min(x, left + screen.availWidth - w - 16), Math.max(top + 16, Math.min(y, top + screen.availHeight - h - 16)));
      } catch {}
    }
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
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [plusReason, setPlusReason] = useState<null | 'limit' | 'trialEnded'>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [lang, setLang] = useState<Lang>('en');
  const t = DICTS[lang];

  useEffect(() => {
    setLang(initialLang());
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = DICTS[lang].dir;
  }, [lang]);
  const switchLang = (to?: Lang) => {
    const next: Lang = to ?? (lang === 'en' ? 'he' : 'en');
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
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
  // a plan scheduled for a time today wakes up on its own: check the clock every half minute
  const clockNow = new Date(useNow(!!data.plans?.length, 30_000));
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
  // the first scheduled streak whose time has come waits on the planet
  const duePlan = (data.plans ?? []).find((p) => planDue(p, clockNow)) ?? null;
  const tomorrowReady = !!duePlan;
  const fractionLeft = timer.durationMs ? remainingMs / timer.durationMs : 1;
  const firstVisit = hydrated && !data.introSeen;

  // ───────── handlers
  const openPanel = (p: Panel) => {
    setConfirm(null);
    setEditPlanId(null);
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

  // Schedule for later: the layer shows the steps itself, so this only returns them.
  const breakLater = async (text: string): Promise<string[] | null> => {
    const res = await decompose(text, 'plan', undefined, whoRef.current);
    if (!res.ok && res.reason === 'limit') {
      leave(() => showPlus('limit'));
      return null;
    }
    if (!res.ok || !res.actions.length) {
      say(t.nothingFound);
      return null;
    }
    return res.actions.map((a) => a.title);
  };
  const whenLabel = (forDate: string, at: string) => {
    const d = new Date(`${forDate}T${at}`);
    const loc = lang === 'he' ? 'he-IL' : 'en-US';
    return `${d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })}, ${d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' })}`;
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

  // "I didn't do it": move on without the "Done." moment; the step won't count toward the reveal
  const skip = () => {
    if (phase === 'done') return;
    dispatch({ type: 'complete', skipped: true });
    say(t.skippedNote);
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

  // the big pale icon on the planet, also when the task itself is tapped
  const centerFlash = useFlash();
  const toggleTimer = () => {
    const st = data.timer.status;
    if (st === 'idle') dispatch({ type: 'timerStart' });
    else if (st === 'running') dispatch({ type: 'timerPause' });
    else if (st === 'paused') dispatch({ type: 'timerResume' });
    else dispatch({ type: 'timerExtend' });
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
  if (data.lastReveal || collectionOpen || (stepsOpen && !!seq) || panel === 'menu' || panel === 'tomorrow' || panel === 'planned') palette = PALETTES.blue;
  const tint = palette[2];

  const showReveal = !!data.lastReveal;
  const freePlan = !!billing && billing.enabled && billing.plan === 'free';
  const menuOpen = panel === 'menu' && !busy;
  const laterOpen = panel === 'tomorrow';
  const plannedOpen = panel === 'planned';
  const welcomeOpen = boot === 'done' && ((firstVisit && panel === 'main') || helpOpen);
  const filled = welcomeOpen || showReveal || collectionOpen || (stepsOpen && !!seq) || menuOpen || laterOpen || plannedOpen;
  const planetStage: PlanetStage =
    boot === 'dot' || boot === 'wipe' ? 'dot' : regrow === 'seed' ? 'seed' : regrow === 'point' ? 'point' : filled ? 'fill' : installOpen ? 'away' : 'full';

  const overlay = welcomeOpen || showReveal || collectionOpen || installOpen || (stepsOpen && !!seq) || menuOpen || laterOpen || plannedOpen;
  const inFocus = timer.status === 'running' || timer.status === 'paused';

  // ───────── what lives inside the planet
  const renderPlanet = () => {
    if (firstVisit && panel === 'main') return null; // the welcome layer explains the app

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
        return (
          <>
            <h1 className="title">{t.checkEmail}</h1>
            <p className="body">{t.checkEmailBody}</p>
            <div className="row">
              <Ghost label={t.back} icon={<IconBack />} onClick={() => openPanel('main')} />
            </div>
          </>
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
            <Ghost label={t.google} onClick={() => auth.google()} />
            {billingUI && <Ghost label="Plus" onClick={() => showPlus(null)} />}
          </div>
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

    // schedule for later lives on its own full-screen layer
    if (panel === 'tomorrow' || panel === 'planned') return null;

    if (panel === 'add' || (!current && !tomorrowReady)) {
      const heading = panel === 'add' ? t.whatElse : t.whatNeeds;
      return (
        <form
          className="capture"
          onSubmit={(e) => {
            e.preventDefault();
            plan('now');
          }}
        >
          <CaptureField
            key={`${panel}-${lang}`}
            id="dump"
            label={heading}
            value={draft}
            onChange={setDraft}
            onSubmit={() => plan('now')}
            examples={t.examplesNow}
          />
        </form>
      );
    }

    if (current) {
      if (phase === 'done') {
        const left = seq!.actions.length - seq!.index - 1;
        return (
          <>
            <h1 className="title-lg">{t.done}</h1>
            <div className="kicker">{left === 0 ? t.sequenceComplete : t.stepsLeft(left)}</div>
          </>
        );
      }
      // The task is the start / pause control: tap it, or the round button under it.
      const st = timer.status;
      const clock = fmt(st === 'idle' ? data.prefs.minutes * 60_000 : remainingMs);
      const label =
        st === 'running' ? t.pauseTask(current.title) : st === 'paused' ? t.resumeTask(current.title) : st === 'finished' ? t.moreMin(data.prefs.minutes) : t.startTask(current.title);
      return (
        <h1 className="center-wrap">
          <button type="button" className="center-btn" onClick={() => { centerFlash.flash(st === 'running' ? WIconPause : WIconPlay); try { navigator.vibrate?.(10); } catch {} toggleTimer(); }} aria-label={label}>
            <span className={`kicker${st === 'idle' ? '' : st === 'finished' ? '' : ' is-hidden'}`} aria-hidden>
              {st === 'finished' ? t.timesUp : t.justThis}
            </span>
            <span className="title" dir="auto">{current.title}</span>
            <span className={`clock${st === 'paused' ? ' is-paused' : ''}`} aria-hidden>{clock}</span>
          </button>
        </h1>
      );
    }

    // morning: yesterday's plan is ready
    return (
      <>
        <div className="kicker">{t.firstReady}</div>
        <h1 className="title" dir="auto">{duePlan!.actions[0].title}</h1>
      </>
    );
  };

  // ───────── the wheel: the round controls of the current screen
  const isCapture = !firstVisit && !busy && (panel === 'add' || (panel === 'main' && !current && !tomorrowReady));
  const focusField = () => document.getElementById('dump')?.focus();
  let wheel: { n?: WheelButton | null; w?: WheelButton | null; e?: WheelButton | null; s?: WheelButton | null } | null = null;
  if (hydrated && !busy && !overlay && !firstVisit) {
    const menuBtn: WheelButton = { label: t.menu, icon: WIconMenu, onClick: () => openPanel('menu') };
    if (panel === 'main' && current && phase === 'idle') {
      const st = timer.status;
      const min = data.prefs.minutes;
      wheel = {
        n: { label: t.todaysSteps, icon: WIconTasks, onClick: () => setStepsOpen(true) },
        w: { label: t.didntDo, icon: WIconSkip, onClick: skip },
        e: { label: st === 'idle' ? t.alreadyDone : st === 'finished' ? t.finished : t.doneIt, icon: WIconDone, onClick: markDone, size: 34, quiet: true },
        s:
          st === 'running'
            ? { label: t.pause, icon: WIconPause, onClick: toggleTimer, size: 34 }
            : { label: st === 'idle' ? t.start(min) : st === 'paused' ? t.resume : t.moreMin(min), icon: WIconPlay, onClick: toggleTimer, size: 34, attention: true, hint: st === 'idle' && seq!.index === 0 },
      };
    } else if (isCapture) {
      wheel = {
        n: menuBtn,
        w:
          panel === 'main'
            ? { label: t.scheduleLater, icon: WIconLater, onClick: () => openPanel('tomorrow') }
            : { label: t.back, icon: WIconBack, onClick: () => openPanel('main') },
        e: {
          label: panel === 'add' ? t.add : t.toFirstStep,
          icon: draft.trim() ? WIconGo : WIconNext,
          bounce: !!draft.trim(),
          onClick: () => (draft.trim() ? plan('now') : focusField()),
          attention: !!draft.trim(),
        },
        s: speech.supported ? { label: speech.listening ? t.listening : t.voice, icon: WIconVoice, onClick: speech.toggle, pressed: speech.listening } : null,
      };
    } else if (panel === 'main' && !current && tomorrowReady) {
      const begin = () => dispatch({ type: 'activateTomorrow' });
      wheel = { n: menuBtn, e: { label: t.letsBegin, icon: WIconNext, onClick: begin }, s: { label: t.letsBegin, icon: WIconPlay, onClick: begin, size: 34 } };
    }
  }

  // ───────── the menu (on the full-screen planet, like Today's steps)
  type MenuItem = [string, () => void, boolean, (p: { size?: number }) => React.JSX.Element];
  const menuItems: MenuItem[] = [];
  if (menuOpen) {
    const go = (p: Panel) => leave(() => openPanel(p));
    const add = (label: string, fn: () => void, icon: MenuItem[3], warn = false) => menuItems.push([label, fn, warn, icon]);
    if (current) add(t.backToFocus, () => leave(() => openPanel('main')), BIconFocus);
    if (seq) add(t.todaysSteps, () => { setStepsOpen(true); openPanel('main'); }, BIconSteps);
    if (current) add(t.splitSmaller, () => leave(() => { openPanel('main'); stuck(); }), BIconSplit);
    add(t.addTasks, () => go('add'), BIconAdd);
    add(t.scheduleLater, () => openPanel('tomorrow'), BIconLater);
    add(t.comingUp, () => openPanel('planned'), BIconComing);
    add(t.artworkCollection, () => { setCollectionOpen(true); openPanel('main'); }, BIconGallery);
    add(t.yourPace, () => go('settings'), BIconPace);
    if (auth.enabled) add(auth.email ? t.account : t.saveProgress, () => { setLinkSent(false); go('account'); }, BIconAccount);
    else if (billingUI) add(t.plusName, () => leave(() => showPlus(null)), BIconAccount);
    if (!installed) add(t.installApp, () => leave(() => { setInstallOpen(true); openPanel('main'); }), BIconInstall);
    if (current || data.backlog.length)
      confirm === 'clear'
        ? add(t.clearAllQ, () => leave(() => { dispatch({ type: 'clearTasks' }); openPanel('main'); }), BIconClear, true)
        : add(t.startOver, () => setConfirm('clear'), BIconClear);
    add(t.switchLang, () => switchLang(), BIconLang);
  }
  const layerFlash = useFlash();
  // the × beside the progress dots asks once, then ends the streak; it forgets the question after a few seconds
  const [endAsk, setEndAsk] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  // On the step screen the four wheel icons rest almost transparent (like the idle ring line) and wake up softly:
  // with a mouse, while the pointer is over the planet; on touch, for 10 seconds after each touch.
  const taskWheel = !!(wheel && panel === 'main' && current && phase === 'idle');
  const [asleep, setAsleep] = useState(false);
  useEffect(() => {
    if (!taskWheel) { setAsleep(false); return; }
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const overPlanet = (x: number, y: number) => {
      const el = document.querySelector('.planet');
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) <= r.width * 0.42;
    };
    const wake = () => {
      setAsleep(false);
      clearTimeout(timer);
      timer = setTimeout(() => setAsleep(true), 10_000);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') setAsleep(!overPlanet(e.clientX, e.clientY));
      else wake();
    };
    const onLeave = () => setAsleep(true);
    const onKey = () => (mouse ? setAsleep(false) : wake());
    if (mouse) setAsleep(true); else wake();
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onMove);
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('keydown', onKey);
    };
  }, [taskWheel]);
  useEffect(() => {
    if (!endAsk) return;
    const id = setTimeout(() => setEndAsk(false), 3500);
    return () => clearTimeout(id);
  }, [endAsk]);

  const contentKey = `${firstVisit}-${panel}-${busy ?? ''}-${current?.id ?? 'none'}-${phase}-${timer.status === 'idle' ? 'i' : timer.status === 'finished' ? 'f' : 'r'}-${tomorrowSaved}-${confirm}`;
  const ready = boot === 'done' && hydrated;
  const showDots = panel === 'main' && !busy && !overlay && seq && current;

  return (
    <div
      className={`app${ready ? ' is-ready' : ''}${planetStage === 'fill' ? ' is-filled' : ''}${settling ? ' is-settling' : ''}${regrow === 'out' ? ' is-fading' : ''}${leaving ? ' is-leaving' : ''}${welcomeOpen ? ' is-welcome' : ''}${asleep && taskWheel ? ' is-wheel-asleep' : ''}`}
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
        {/* the wordmark also opens the menu, from any screen */}
        <button
          className="brand logotype"
          onClick={() => (menuOpen ? leave(() => openPanel('main')) : openPanel('menu'))}
          aria-label={menuOpen ? t.closeMenu : t.menuAria}
          aria-expanded={menuOpen}
          disabled={!!busy || firstVisit}
        >
          <span className="brand-dot" />
          focal point
        </button>
        {!welcomeOpen && !firstVisit && (
          <button type="button" className="help-btn" aria-label={t.howItWorks} onClick={() => { setStepsOpen(false); openPanel('main'); setHelpOpen(true); }} disabled={!!busy}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
              <circle cx="12" cy="12" r="9.2" />
              <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6" />
              <circle cx="12" cy="16.9" r="0.9" fill="currentColor" stroke="none" />
            </svg>
          </button>
        )}
      </header>

      {/* the first screens: a small language picker at the bottom centre; it opens sideways */}
      {(welcomeOpen || ((firstVisit || isCapture) && panel === 'main' && !overlay)) && (
        <div className={`lang-pick${langOpen ? ' is-open' : ''}`} role="group" aria-label="Language · שפה">
          <button type="button" className="lang-current" lang={lang} aria-expanded={langOpen} onClick={() => setLangOpen(!langOpen)}>
            {lang === 'en' ? 'EN' : 'עב'}
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="lang-chev"><path d="M3.5 2L6.5 5L3.5 8" /></svg>
          </button>
          <div className="lang-more" aria-hidden={!langOpen}>
            {(['en', 'he'] as const).filter((l) => l !== lang).map((l) => (
              <button
                key={l}
                type="button"
                lang={l}
                tabIndex={langOpen ? 0 : -1}
                onClick={() => {
                  setLangOpen(false);
                  switchLang(l);
                }}
              >
                {l === 'en' ? 'English' : 'עברית'}
              </button>
            ))}
          </div>
        </div>
      )}


      <Planet
        palette={palette}
        stage={planetStage}
        dial={
          panel === 'main' && current && phase === 'idle' && !busy && !overlay
            ? timer.status === 'idle'
              ? { minutes: data.prefs.minutes, onChange: (m) => dispatch({ type: 'setMinutes', minutes: m }), label: t.dialLabel, unit: t.minUnit }
              : inFocus
                ? {
                    minutes: Math.max(1, Math.ceil(remainingMs / 60_000)),
                    onChange: (m) => dispatch({ type: 'timerSet', minutes: m }),
                    label: t.dialLeftLabel,
                    unit: t.minUnit,
                    steps: MINUTE_STEPS,
                    degPerStep: DEG_PER_MINUTE,
                    handle: true,
                  }
                : null
            : null
        }
        ring={panel === 'main' && current && phase === 'idle' && !overlay && !busy ? (timer.status === 'idle' ? 1 : timer.status === 'finished' ? 0 : fractionLeft) : null}
        ringDim={timer.status === 'idle'}
        wheel={ready ? wheel : null}>
        {centerFlash.node}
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
          const dots =
            inFocus || phase === 'done' ? (
              <div className="dots-in" aria-label={t.stepOf(seq!.index + 1, seq!.actions.length)}>{inner}</div>
            ) : (
              <button type="button" className="dots-in" aria-label={`${t.stepOf(seq!.index + 1, seq!.actions.length)} · ${t.todaysSteps}`} onClick={() => setStepsOpen(true)}>
                {inner}
              </button>
            );
          // A small × beside them ends the streak and leaves it entirely. Two taps, so it never happens by accident.
          return (
            <div className="dots">
              {dots}
              {phase !== 'done' && (
                <button
                  type="button"
                  className={`dots-end${endAsk ? ' is-asking' : ''}`}
                  aria-label={endAsk ? t.endStreakQ : t.endStreak}
                  onClick={() => {
                    if (!endAsk) {
                      setEndAsk(true);
                      return;
                    }
                    setEndAsk(false);
                    dispatch({ type: 'clearTasks' });
                  }}
                >
                  {endAsk && <span className="dots-end-q">{t.endStreakQ}</span>}
                  <IconClose size={14} />
                </button>
              )}
            </div>
          );
        })()
      )}


      {menuOpen && (
        <section className={`layer menu-layer on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="menu-title">
          {layerFlash.node}
          <div className="layer-head">
            <h1 id="menu-title" className="layer-title">{t.menu}</h1>
          </div>
          <ul className="menu-list">
            {menuItems.map(([label, fn, warn, Icon]) => (
              <li key={label}>
                <button type="button" className={warn ? 'is-warn' : ''} onClick={fn}>
                  <span className="menu-ic"><Icon size={22} /></span>
                  <span>{label}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="layer-foot">
            <button
              type="button"
              className="layer-btn"
              aria-label={current ? t.backToFocus : t.closeMenu}
              onClick={() => leave(() => openPanel('main'))}
            >
              <WIconFocus />
            </button>
          </div>
        </section>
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
          onInsert={(title, at) => dispatch({ type: 'insertAction', title, at })}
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

      {laterOpen && (
        <LaterLayer
          key={editPlanId ?? 'new'}
          initial={editPlanId ? data.plans?.find((x) => x.id === editPlanId) : undefined}
          t={t}
          comingUpLabel={t.comingUpLink(data.plans?.length ?? 0)}
          onComingUp={() => openPanel('planned')}
          lang={lang}
          value={draft}
          onChange={setDraft}
          speech={speech}
          breakdown={breakLater}
          onSave={(forDate, at, steps) => {
            dispatch({ type: 'saveTomorrow', forDate, at, actions: toActions(steps.map((title) => ({ title, minutes: 5 }))), id: editPlanId ?? undefined });
            setDraft('');
            if (editPlanId) {
              openPanel('planned'); // an edited streak goes back to the list
              say(t.laterSaved(whenLabel(forDate, at)));
              return;
            }
            leave(() => openPanel('main'));
            setTimeout(() => say(t.laterSaved(whenLabel(forDate, at))), 1900);
          }}
          onClose={() => (editPlanId ? openPanel('planned') : leave(() => openPanel('main')))}
          leaving={leaving}
        />
      )}

      {welcomeOpen && (
        <WelcomeLayer
          t={t}
          lang={lang}
          leaving={leaving}
          onStart={() => leave(() => { if (firstVisit) dispatch({ type: 'introSeen' }); setHelpOpen(false); })}
        />
      )}

      {plannedOpen && (
        <ComingUpLayer
          t={t}
          lang={lang}
          plans={data.plans ?? []}
          onStart={(id) => leave(() => { dispatch({ type: 'activateTomorrow', id }); openPanel('main'); })}
          onRemove={(id) => dispatch({ type: 'deletePlan', id })}
          onEdit={(id) => { openPanel('tomorrow'); setEditPlanId(id); }}
          onSchedule={() => openPanel('tomorrow')}
          onClose={() => leave(() => openPanel('main'))}
          leaving={leaving}
        />
      )}

      {collectionOpen && (
        <section className={`layer collection on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="col-title">
          {layerFlash.node}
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
          <div className="layer-foot">
            <button
              type="button"
              className="layer-btn"
              aria-label={t.backToFocus}
              onClick={() => {
                layerFlash.flash(WIconFocus);
                leave(() => setCollectionOpen(false));
              }}
            >
              <WIconFocus />
            </button>
          </div>
        </section>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
