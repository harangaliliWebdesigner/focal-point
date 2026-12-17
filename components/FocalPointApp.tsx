'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { artworkLabel } from '@/lib/artwork';
import { decompose } from '@/lib/decompose';
import { useNow, useSpeech, useWakeLock } from '@/lib/hooks';
import { freshData, loadData, localDate, rootReducer, saveData, toActions, tomorrowDate } from '@/lib/state';
import { beacon, formatCode, getCode, normalizeCode, pull, push, setCode } from '@/lib/sync';
import { AppData, TILE_COUNT } from '@/lib/types';
import ArtworkView from './ArtworkView';
import { IconCheck, IconChevron, IconCloud, IconCopy, IconMic, IconSplit } from './Icons';
import Intro from './Intro';
import { CollectionOverlay, RevealOverlay } from './Overlays';
import Screen from './Screen';
import Wheel, { WheelConfig } from './Wheel';

type Panel = 'main' | 'menu' | 'add' | 'tomorrow' | 'settings';
type Busy = null | 'plan' | 'stuck' | 'tomorrow';
type ThemePref = 'auto' | 'light' | 'dark';
type Sync = 'off' | 'syncing' | 'saved' | 'error';

const IS_DEV = process.env.NODE_ENV !== 'production';
const THEME_KEY = 'focal-point:theme';
const SYNCED_KEY = 'focal-point:synced-with';

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** neutral → amber → warm terracotta as the interval runs out. Returns 0..1 warmth. */
function warmthFor(fractionLeft: number) {
  if (fractionLeft > 0.4) return 0;
  if (fractionLeft > 0.15) return ((0.4 - fractionLeft) / 0.25) * 0.55;
  return 0.55 + ((0.15 - fractionLeft) / 0.15) * 0.45;
}
function warmColor(w: number) {
  if (w <= 0) return 'var(--bar)';
  if (w <= 0.55) return `color-mix(in oklab, var(--bar), #d89a3a ${Math.round((w / 0.55) * 100)}%)`;
  return `color-mix(in oklab, #d89a3a, #d4582f ${Math.round(((w - 0.55) / 0.45) * 100)}%)`;
}

export default function FocalPointApp() {
  const [data, dispatch] = useReducer(rootReducer, undefined, () => freshData());
  const [hydrated, setHydrated] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [panel, setPanel] = useState<Panel>('main');
  const [busy, setBusy] = useState<Busy>(null);
  const [phase, setPhase] = useState<'idle' | 'done'>('idle');
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | 'clear' | 'reset'>(null);
  const [tomorrowSaved, setTomorrowSaved] = useState(false);
  const [draft, setDraft] = useState('');
  const [customMin, setCustomMin] = useState('');
  const [theme, setTheme] = useState<ThemePref>('auto');
  const [code, setCodeState] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [sync, setSync] = useState<Sync>('off');
  const [lastSync, setLastSync] = useState<number | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dataRef = useRef<AppData>(data);
  dataRef.current = data;
  const codeRef = useRef('');
  const syncReady = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef(false);

  const say = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  // ───────── theme
  useEffect(() => {
    try {
      setTheme((localStorage.getItem(THEME_KEY) as ThemePref) || 'auto');
    } catch {}
  }, []);
  useEffect(() => {
    const m = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && m.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1b1b1d' : '#e6e6e8');
    };
    apply();
    m.addEventListener('change', apply);
    return () => m.removeEventListener('change', apply);
  }, [theme]);
  const chooseTheme = (t: ThemePref) => {
    setTheme(t);
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {}
  };

  // ───────── persistence: local first, then the cloud
  useEffect(() => {
    const local = loadData();
    dispatch({ type: 'hydrate', data: local });
    setHydrated(true);
    const c = getCode();
    codeRef.current = c;
    setCodeState(c);

    (async () => {
      setSync('syncing');
      const remote = await pull(c);
      if (!remote) {
        setSync('error');
        syncReady.current = true;
        return;
      }
      let syncedWith: string | null = null;
      try {
        syncedWith = localStorage.getItem(SYNCED_KEY);
      } catch {}
      if (remote.found && (syncedWith !== c || (remote.updatedAt || 0) > (dataRef.current.updatedAt || 0))) {
        dispatch({ type: 'hydrate', data: { ...freshData(), ...remote.data, introSeen: true } });
      } else if (!remote.found || (dataRef.current.updatedAt || 0) > (remote.updatedAt || 0)) {
        await push(c, dataRef.current);
      }
      try {
        localStorage.setItem(SYNCED_KEY, c);
      } catch {}
      syncReady.current = true;
      setSync('saved');
      setLastSync(Date.now());
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveData(data);
    if (!syncReady.current) return;
    pending.current = true;
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      setSync('syncing');
      const ok = await push(codeRef.current, dataRef.current);
      pending.current = !ok;
      setSync(ok ? 'saved' : 'error');
      if (ok) setLastSync(Date.now());
    }, 1200);
  }, [data, hydrated]);

  // Pull newer progress when coming back to the app (e.g. edited on another device); flush on leave.
  useEffect(() => {
    const onVis = async () => {
      if (document.visibilityState === 'hidden') {
        if (pending.current && syncReady.current) beacon(codeRef.current, dataRef.current);
        return;
      }
      if (!syncReady.current || pending.current) return;
      const remote = await pull(codeRef.current);
      if (remote?.found && (remote.updatedAt || 0) > (dataRef.current.updatedAt || 0)) {
        dispatch({ type: 'hydrate', data: { ...freshData(), ...remote.data, introSeen: true } });
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const connectCode = async () => {
    const c = normalizeCode(codeInput);
    if (c.length !== 12) return say('הקוד צריך להיות 12 תווים.');
    if (c === codeRef.current) return say('זה כבר הקוד של המכשיר הזה.');
    const remote = await pull(c);
    if (!remote) return say('אין חיבור כרגע. אפשר לנסות שוב.');
    if (!remote.found) return say('לא נמצאה התקדמות עם הקוד הזה.');
    setCode(c);
    codeRef.current = c;
    setCodeState(c);
    try {
      localStorage.setItem(SYNCED_KEY, c);
    } catch {}
    dispatch({ type: 'hydrate', data: { ...freshData(), ...remote.data, introSeen: true } });
    setCodeInput('');
    say('ההתקדמות נטענה.');
    setPanel('main');
  };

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
    const res = await decompose(text, 'plan');
    setBusy(null);
    if (!res.ok || !res.actions.length) {
      say('לא מצאנו כאן משהו לעשות. אפשר לנסח אחרת.');
      return;
    }
    if (res.local && IS_DEV) say(`מצב פיתוח: Claude לא זמין (${res.reason}).`);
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

  const markDone = () => {
    if (phase === 'done') return;
    setPhase('done');
    try {
      navigator.vibrate?.(30);
    } catch {}
    setTimeout(() => {
      dispatch({ type: 'complete' });
      setPhase('idle');
    }, 900);
  };

  const stuck = async () => {
    if (!current) return;
    setBusy('stuck');
    const context = seq ? seq.actions.map((a) => a.title).join(' / ') : undefined;
    const res = await decompose(current.title, 'stuck', context);
    setBusy(null);
    if (!res.ok || res.actions.length < 2) return say('לא הצלחנו להקטין את זה עכשיו. אפשר להתחיל ב-2 דקות בלבד.');
    dispatch({ type: 'stuck', actions: toActions(res.actions) });
  };

  const later = () => {
    if (!seq || seq.actions.length - seq.index < 2) return say('זה הצעד האחרון ברצף.');
    dispatch({ type: 'later' });
    say('נחזור לזה בסוף הרצף.');
  };

  const finishIntro = useCallback(() => {
    setShowIntro(false);
    dispatch({ type: 'introSeen' });
  }, []);

  const speech = useSpeech((t) => setDraft((prev) => (prev.trim() ? `${prev.trim()} ${t}` : t)));

  // ───────── what the wheel does in each state
  const menuToggle = () => openPanel(panel === 'menu' ? 'main' : 'menu');
  let wheel: WheelConfig = { center: { label: '' }, onMenu: busy ? undefined : menuToggle, menuOpen: panel === 'menu' };
  let title = 'Focal Point';

  const captureWheel = (label: string, target: 'now' | 'tomorrow') => ({
    ...wheel,
    center: { label, onClick: draft.trim() ? () => plan(target) : undefined },
    onPlay: speech.supported ? speech.toggle : undefined,
    playLabel: 'הקלטה קולית',
  });

  if (busy) {
    wheel = { ...wheel, center: { label: 'רגע…' } };
  } else if (panel === 'menu') {
    title = 'תפריט';
    wheel = { ...wheel, center: { label: 'חזרה', onClick: () => openPanel('main') } };
  } else if (panel === 'settings') {
    title = 'הגדרות';
    wheel = { ...wheel, center: { label: 'חזרה', onClick: () => openPanel('main') } };
  } else if (panel === 'add') {
    title = 'להוסיף';
    wheel = captureWheel('הוספה', 'now');
  } else if (panel === 'tomorrow') {
    title = 'מחר';
    wheel = tomorrowSaved ? { ...wheel, center: { label: 'חזרה', onClick: () => openPanel('main') } } : captureWheel('שמירה', 'tomorrow');
  } else if (current) {
    title = 'עכשיו';
    const restart = () => dispatch({ type: 'timerStart' });
    const base = { ...wheel, onNext: later, nextLabel: 'אחר כך', breathing: running };
    if (phase === 'done') wheel = { ...base, center: { label: 'בוצע', icon: <IconCheck size={18} /> } };
    else if (timer.status === 'idle')
      wheel = { ...base, center: { label: 'להתחיל', onClick: restart }, onPlay: restart, playLabel: 'להתחיל' };
    else if (timer.status === 'running')
      wheel = {
        ...base,
        center: { label: 'בוצע', icon: <IconCheck size={18} />, onClick: markDone },
        onPlay: () => dispatch({ type: 'timerPause' }),
        playLabel: 'הפסקה',
        onPrev: restart,
        prevLabel: 'מההתחלה',
      };
    else if (timer.status === 'paused')
      wheel = {
        ...base,
        center: { label: 'בוצע', icon: <IconCheck size={18} />, onClick: markDone },
        onPlay: () => dispatch({ type: 'timerResume' }),
        playLabel: 'להמשיך',
        onPrev: restart,
        prevLabel: 'מההתחלה',
      };
    else
      wheel = {
        ...base,
        center: { label: 'בוצע', icon: <IconCheck size={18} />, onClick: markDone },
        onPlay: () => dispatch({ type: 'timerExtend' }),
        playLabel: `עוד ${data.prefs.minutes} דקות`,
        onPrev: restart,
        prevLabel: 'מההתחלה',
      };
  } else if (tomorrowReady) {
    title = 'בוקר טוב';
    wheel = { ...wheel, center: { label: 'מתחילים', onClick: () => dispatch({ type: 'activateTomorrow' }) } };
  } else {
    wheel = captureWheel('לפרק', 'now');
  }

  // Keyboard: space = play/pause, Enter = center, Esc = menu (when not typing)
  const wheelRef = useRef(wheel);
  wheelRef.current = wheel;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.tagName === 'TEXTAREA' || t.tagName === 'INPUT';
      const w = wheelRef.current;
      if (typing) {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) w.center.onClick?.();
        return;
      }
      if (e.key === ' ' && w.onPlay) {
        e.preventDefault();
        w.onPlay();
      } else if (e.key === 'Escape') w.onMenu?.();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  // ───────── screen content
  const renderScreen = () => {
    if (busy) {
      return (
        <div className="scr-center" role="status">
          <div className="scr-loading"><span /></div>
          <p className="scr-muted">{busy === 'stuck' ? 'רגע. מקטינים את זה.' : 'רגע. מסדרים את זה לצעדים.'}</p>
        </div>
      );
    }

    if (panel === 'menu') {
      const items: [string, () => void, string?][] = [];
      if (current) items.push(['עכשיו', () => openPanel('main')]);
      items.push(['להוסיף משימות', () => openPanel('add')]);
      items.push(['להכין את מחר', () => openPanel('tomorrow')]);
      items.push(['האוסף', () => { setCollectionOpen(true); openPanel('main'); }]);
      items.push(['הגדרות', () => openPanel('settings')]);
      if (current || data.backlog.length)
        items.push(
          confirm === 'clear'
            ? ['לנקות את כל הצעדים?', () => { dispatch({ type: 'clearTasks' }); openPanel('main'); }, 'danger']
            : ['להתחיל מחדש', () => setConfirm('clear')],
        );
      return (
        <ul className="ipod-list" role="menu">
          {items.map(([label, fn, tone]) => (
            <li key={label}>
              <button role="menuitem" onClick={fn} className={tone === 'danger' ? 'is-danger' : ''}>
                <span>{label}</span>
                <IconChevron size={16} />
              </button>
            </li>
          ))}
        </ul>
      );
    }

    if (panel === 'settings') {
      const opts = [3, 5, 10];
      const isCustom = !opts.includes(data.prefs.minutes);
      return (
        <div className="settings">
          <section>
            <h3>משך כל נקודה</h3>
            <div className="seg" role="radiogroup" aria-label="משך מיקוד">
              {opts.map((m) => (
                <button key={m} role="radio" aria-checked={data.prefs.minutes === m} className={data.prefs.minutes === m ? 'is-on' : ''} onClick={() => dispatch({ type: 'setMinutes', minutes: m })}>
                  {m}′
                </button>
              ))}
              <label className={isCustom ? 'is-on' : ''}>
                <span className="sr-only">משך מותאם בדקות</span>
                <input
                  inputMode="numeric"
                  placeholder={isCustom ? `${data.prefs.minutes}′` : 'אחר'}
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
          </section>

          <section>
            <h3>תצוגה</h3>
            <div className="seg" role="radiogroup" aria-label="תצוגה">
              {(['light', 'dark', 'auto'] as ThemePref[]).map((t) => (
                <button key={t} role="radio" aria-checked={theme === t} className={theme === t ? 'is-on' : ''} onClick={() => chooseTheme(t)}>
                  {t === 'light' ? 'בהיר' : t === 'dark' ? 'כהה' : 'אוטומטי'}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3>סנכרון בין מכשירים</h3>
            <p className="scr-muted small">
              <IconCloud size={14} />{' '}
              {sync === 'saved' && lastSync
                ? `נשמר בענן · ${new Date(lastSync).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`
                : sync === 'syncing'
                  ? 'שומר…'
                  : sync === 'error'
                    ? 'אין חיבור לענן כרגע. נשמר במכשיר.'
                    : 'נשמר במכשיר'}
            </p>
            <div className="code-row">
              <code dir="ltr">{formatCode(code)}</code>
              <button
                className="mini-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(formatCode(code)).then(() => say('הקוד הועתק.'), () => {});
                }}
              >
                <IconCopy size={15} />
                העתקה
              </button>
            </div>
            <p className="scr-muted small">הקוד הזה הוא המפתח להתקדמות שלך. כדאי לשמור אותו ולא לשתף.</p>
            <div className="code-row">
              <input
                dir="ltr"
                className="code-input"
                placeholder="קוד ממכשיר אחר"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && connectCode()}
                aria-label="קוד ממכשיר אחר"
              />
              <button className="mini-btn" onClick={connectCode} disabled={normalizeCode(codeInput).length !== 12}>
                חיבור
              </button>
            </div>
          </section>

          <section>
            {confirm === 'reset' ? (
              <button className="text-btn is-danger" onClick={() => { dispatch({ type: 'resetAll' }); openPanel('main'); }}>
                למחוק הכול, כולל האוסף?
              </button>
            ) : (
              <button className="text-btn" onClick={() => setConfirm('reset')}>ניקוי זיכרון</button>
            )}
          </section>
        </div>
      );
    }

    if (panel === 'tomorrow' && tomorrowSaved) {
      return (
        <div className="scr-center">
          <h2 className="scr-title">מחר מוכן.</h2>
          <p className="scr-muted">בבוקר, הנקודה הראשונה תחכה כאן. בלי לתכנן שוב.</p>
        </div>
      );
    }

    if (panel === 'add' || panel === 'tomorrow' || (!current && !tomorrowReady)) {
      const heading = panel === 'tomorrow' ? 'מה מחכה מחר?' : panel === 'add' ? 'מה עוד?' : 'מה צריך לעשות?';
      const hint =
        panel === 'tomorrow'
          ? 'כותבים הכול, נשמור לבוקר.'
          : 'כותבים או אומרים הכול, בלי לסדר. נפרק לצעדים קטנים.';
      return (
        <div className="capture">
          <h2 className="scr-title">{heading}</h2>
          <p className="scr-muted small">{hint}</p>
          <label className="sr-only" htmlFor="dump">{heading}</label>
          <textarea
            id="dump"
            dir="auto"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={panel === 'tomorrow' ? 'לשלוח את ההצעה להתקשר לרופא…' : 'לעדכן קורות חיים להתקשר לביטוח לשלוח חשבונית לעומרי…'}
          />
          <div className="capture-foot">
            {speech.supported ? (
              <button className={`text-btn${speech.listening ? ' is-live' : ''}`} onClick={speech.toggle} aria-pressed={speech.listening}>
                <IconMic size={15} />
                {speech.listening ? 'מקשיב… (▶❙❙ לעצור)' : 'בקול'}
              </button>
            ) : (
              <span />
            )}
            {draft.trim() ? <span className="scr-muted small hint-down">הכפתור במרכז ↓</span> : <span />}
          </div>
        </div>
      );
    }

    if (current) {
      if (phase === 'done') {
        return (
          <div className="scr-center">
            <span className="done-check"><IconCheck size={30} /></span>
            <h2 className="scr-title">בוצע.</h2>
          </div>
        );
      }
      const elapsed = timer.durationMs - remainingMs;
      const w = timer.status === 'idle' ? 0 : warmthFor(fractionLeft);
      const long = current.title.length > 40;
      return (
        <div className="now" key={current.id}>
          <p className="now-meta">
            {timer.status === 'finished' ? <span className="is-warm">הזמן נגמר.</span> : `${seq!.index + 1} מתוך ${seq!.actions.length}`}
          </p>
          <h1 className={`now-title${long ? ' is-long' : ''}`} dir="auto">{current.title}</h1>
          <button className="text-btn stuck" onClick={stuck}>
            <IconSplit size={15} />
            נתקעתי
          </button>
          <div className="progress" aria-hidden={timer.status === 'idle'}>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(elapsed / timer.durationMs) * 100}%`, background: warmColor(w) }} />
            </div>
            <div className="progress-times" dir="ltr" style={{ color: w > 0.2 ? warmColor(w) : undefined }}>
              <span>{fmt(elapsed)}</span>
              <span className={`time-left${timer.status === 'paused' ? ' is-paused' : ''}`}>-{fmt(remainingMs)}</span>
            </div>
          </div>
        </div>
      );
    }

    // tomorrow ready
    return (
      <div className="now">
        <p className="now-meta">הנקודה הראשונה שלך מוכנה.</p>
        <h1 className="now-title" dir="auto">{data.tomorrow!.actions[0].title}</h1>
        <p className="scr-muted small">אתמול כבר החלטת. רק להתחיל.</p>
      </div>
    );
  };

  if (!hydrated) return <div className="app" />;

  const screenKey = `${panel}-${busy ?? ''}-${current?.id ?? 'none'}-${phase}-${tomorrowSaved}`;

  return (
    <div className={`app${running ? ' is-focusing' : ''}`}>
      <main className="stage">
        <aside className="side side-seq" aria-label="התקדמות ברצף">
          {seq && (
            <>
              <p className="mono-label">רצף · {Math.min(seq.index + 1, seq.actions.length)}/{seq.actions.length}</p>
              <ol className="seq-rail">
                {seq.actions.map((a, i) => (
                  <li key={a.id} className={i < seq.index ? 'is-done' : i === seq.index ? 'is-current' : ''}>
                    <span className="rail-dot" />
                  </li>
                ))}
              </ol>
              {data.backlog.length > 0 && <p className="side-note">ועוד {data.backlog.length} בהמשך</p>}
            </>
          )}
        </aside>

        <div className="device">
          <Screen
            title={title}
            playing={current && panel === 'main' && (timer.status === 'running' || timer.status === 'paused') ? timer.status : null}
            revealed={data.artwork.revealed.length}
            onBattery={() => setCollectionOpen(true)}
            screenKey={screenKey}
          >
            {renderScreen()}
          </Screen>
          <Wheel {...wheel} />
        </div>

        <aside className="side side-art" aria-label="הציור הנוכחי">
          <button className="art-thumb" onClick={() => setCollectionOpen(true)} aria-label="פתיחת האוסף">
            <ArtworkView artwork={data.artwork} className="artwork-thumb" />
          </button>
          <p className="mono-label">{artworkLabel(data.artwork.number)} · {data.artwork.revealed.length}/{TILE_COUNT}</p>
        </aside>
      </main>

      {toast && <div className="toast" role="status">{toast}</div>}

      {data.lastReveal && (
        <RevealOverlay
          reveal={data.lastReveal}
          hasNext={!!data.sequence}
          onContinue={() => {
            dispatch({ type: 'clearReveal' });
            setPanel('main');
          }}
        />
      )}

      {collectionOpen && <CollectionOverlay current={data.artwork} collection={data.collection} onClose={() => setCollectionOpen(false)} />}

      {showIntro && <Intro returning={data.introSeen} onDone={finishIntro} />}
    </div>
  );
}
