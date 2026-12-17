'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { artworkLabel } from '@/lib/artwork';
import { decompose } from '@/lib/decompose';
import { useNow, useWakeLock } from '@/lib/hooks';
import { freshData, loadData, localDate, rootReducer, saveData, toActions, tomorrowDate } from '@/lib/state';
import { beacon, getCode, pull, push } from '@/lib/sync';
import { AppData } from '@/lib/types';
import { TILE_COUNT } from '@/lib/types';
import ArtworkView from './ArtworkView';
import Backdrop from './Backdrop';
import CaptureBox from './CaptureBox';
import FocusAction from './FocusAction';
import FocusCircle from './FocusCircle';
import { IconBack, IconFocus, IconGrid, IconMenu, IconMoon, IconPlay, IconPlus, IconRefresh, IconSliders } from './Icons';
import Intro from './Intro';
import { CollectionOverlay, RevealOverlay } from './Overlays';

type Panel = 'main' | 'menu' | 'add' | 'tomorrow' | 'settings';
type Busy = null | 'plan' | 'stuck' | 'tomorrow';

const IS_DEV = process.env.NODE_ENV !== 'production';

export default function FocalPointApp() {
  const [data, dispatch] = useReducer(rootReducer, undefined, () => freshData());
  const [hydrated, setHydrated] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [panel, setPanel] = useState<Panel>('main');
  const [busy, setBusy] = useState<Busy>(null);
  const [phase, setPhase] = useState<'idle' | 'done'>('idle');
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tomorrowSaved, setTomorrowSaved] = useState(false);
  const [customMin, setCustomMin] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // ---- persistence
  // Local first, then a silent cloud copy per user (anonymous device code).
  const dataRef = useRef<AppData>(data);
  dataRef.current = data;
  const codeRef = useRef('');
  const syncReady = useRef(false);
  const pending = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    dispatch({ type: 'hydrate', data: loadData() });
    setHydrated(true);
    const code = getCode();
    codeRef.current = code;
    (async () => {
      const remote = await pull(code);
      if (remote?.found && (remote.updatedAt || 0) > (dataRef.current.updatedAt || 0)) {
        dispatch({ type: 'hydrate', data: { ...freshData(), ...remote.data, introSeen: true } });
      } else if (remote && (!remote.found || (dataRef.current.updatedAt || 0) > (remote.updatedAt || 0))) {
        await push(code, dataRef.current);
      }
      syncReady.current = true;
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveData(data);
    if (!syncReady.current) return;
    pending.current = true;
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      pending.current = !(await push(codeRef.current, dataRef.current));
    }, 1500);
  }, [data, hydrated]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden' && pending.current && syncReady.current) beacon(codeRef.current, dataRef.current);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const say = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  // ---- timer
  const { timer } = data;
  const running = timer.status === 'running';
  const now = useNow(running);
  const remainingMs =
    timer.status === 'running' && timer.endsAt
      ? Math.max(0, timer.endsAt - now)
      : timer.status === 'finished'
        ? 0
        : timer.remainingMs;

  useEffect(() => {
    if (running && remainingMs <= 0) {
      dispatch({ type: 'timerFinish' });
      try {
        navigator.vibrate?.([120, 80, 120]);
      } catch {}
    }
  }, [running, remainingMs]);
  useWakeLock(running);

  // Document title mirrors the countdown, useful when the tab is in the background.
  useEffect(() => {
    document.title = running ? `${Math.floor(Math.ceil(remainingMs / 1000) / 60)}:${String(Math.ceil(remainingMs / 1000) % 60).padStart(2, '0')} · Focal Point` : 'Focal Point';
  }, [running, remainingMs]);

  // ---- derived
  const seq = data.sequence;
  const current = seq ? seq.actions[seq.index] : null;
  const remainingInSeq = seq ? seq.actions.length - seq.index : 0;
  const tomorrowReady = !!data.tomorrow && data.tomorrow.forDate <= localDate() && data.tomorrow.actions.length > 0;
  const fractionLeft = current && timer.status !== 'idle' ? remainingMs / timer.durationMs : null;

  // ---- handlers
  const plan = async (text: string, target: 'now' | 'tomorrow') => {
    setBusy(target === 'now' ? 'plan' : 'tomorrow');
    const res = await decompose(text, 'plan');
    setBusy(null);
    if (!res.ok || !res.actions.length) {
      say('לא מצאנו כאן משהו לעשות. אפשר לנסות לנסח אחרת.');
      return;
    }
    if (res.local && IS_DEV) say(`מצב פיתוח: Claude לא זמין (${res.reason}). בדקו ANTHROPIC_API_KEY ב-.env.local`);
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
    }, 850);
  };

  const stuck = async () => {
    if (!current) return;
    setBusy('stuck');
    const context = seq ? seq.actions.map((a) => a.title).join(' / ') : undefined;
    const res = await decompose(current.title, 'stuck', context);
    setBusy(null);
    if (!res.ok || res.actions.length < 2) {
      say('לא הצלחנו להקטין את זה עכשיו. אפשר להתחיל ב-2 דקות בלבד.');
      return;
    }
    dispatch({ type: 'stuck', actions: toActions(res.actions) });
  };

  const openPanel = (p: Panel) => {
    setConfirmClear(false);
    setConfirmReset(false);
    setTomorrowSaved(false);
    setPanel(p);
  };

  const finishIntro = useCallback(() => {
    setShowIntro(false);
    dispatch({ type: 'introSeen' });
  }, []);

  // ---- caption above the circle
  let caption = '';
  if (panel === 'main' && !busy) {
    if (current) {
      caption =
        remainingInSeq <= 1
          ? 'צעד אחרון, ונחשוף עוד מהציור.'
          : `עוד ${remainingInSeq} צעדים ונחשוף עוד מהציור.`;
    } else if (tomorrowReady) caption = 'אתמול כבר החלטת. רק להתחיל.';
    else caption = 'כותבים הכול. נתחיל בצעד קטן.';
  }

  // ---- circle content
  const renderCircle = () => {
    if (busy === 'plan' || busy === 'tomorrow' || busy === 'stuck') {
      return (
        <div className="thinking enter" role="status">
          <span className="thinking-dot" aria-hidden />
          <p>{busy === 'stuck' ? 'רגע. מקטינים את זה.' : 'רגע. מסדרים את זה לצעדים.'}</p>
        </div>
      );
    }

    if (panel === 'menu') {
      return (
        <nav className="menu enter" aria-label="תפריט">
          <ul>
            {current && (
              <li><button onClick={() => openPanel('main')}><IconFocus />חזרה למיקוד</button></li>
            )}
            <li><button onClick={() => openPanel('add')}><IconPlus />להוסיף משימות</button></li>
            <li><button onClick={() => openPanel('tomorrow')}><IconMoon />להכין את מחר</button></li>
            <li><button onClick={() => { setCollectionOpen(true); setPanel('main'); }}><IconGrid />הציור והאוסף</button></li>
            <li><button onClick={() => openPanel('settings')}><IconSliders />בקצב שלך</button></li>
            {(current || data.backlog.length > 0) && (
              <li>
                {confirmClear ? (
                  <button className="is-danger" onClick={() => { dispatch({ type: 'clearTasks' }); openPanel('main'); }}>
                    <IconRefresh />לנקות את כל הצעדים?
                  </button>
                ) : (
                  <button onClick={() => setConfirmClear(true)}><IconRefresh />להתחיל מחדש</button>
                )}
              </li>
            )}
          </ul>
        </nav>
      );
    }

    if (panel === 'add') {
      return (
        <CaptureBox
          heading="מה עוד?"
          placeholder={'עוד משהו שצריך לעשות…'}
          submitLabel="להוסיף"
          autoFocus
          onSubmit={(t) => plan(t, 'now')}
          secondary={{ label: 'חזרה', onClick: () => openPanel('main') }}
        />
      );
    }

    if (panel === 'tomorrow') {
      if (tomorrowSaved) {
        return (
          <div className="note enter">
            <h2 className="circle-heading">מחר מוכן.</h2>
            <p className="note-sub">בבוקר, הנקודה הראשונה תחכה כאן. בלי לתכנן שוב.</p>
            <button className="btn-primary" onClick={() => openPanel('main')}>חזרה</button>
          </div>
        );
      }
      return (
        <CaptureBox
          heading="מה מחכה מחר?"
          placeholder={'לשלוח את ההצעה\nלהתקשר לרופא'}
          submitLabel="לשמור למחר"
          autoFocus
          onSubmit={(t) => plan(t, 'tomorrow')}
          secondary={{ label: 'חזרה', onClick: () => openPanel('main') }}
        />
      );
    }

    if (panel === 'settings') {
      const opts = [3, 5, 10];
      const isCustom = !opts.includes(data.prefs.minutes);
      return (
        <div className="settings enter">
          <h2 className="circle-heading">בקצב שלך.</h2>
          <p className="note-sub">כמה זמן כל נקודת מיקוד?</p>
          <div className="chips" role="radiogroup" aria-label="משך מיקוד">
            {opts.map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={data.prefs.minutes === m}
                className={`chip${data.prefs.minutes === m ? ' is-on' : ''}`}
                onClick={() => dispatch({ type: 'setMinutes', minutes: m })}
              >
                {m}′
              </button>
            ))}
            <label className={`chip chip-input${isCustom ? ' is-on' : ''}`}>
              <span className="sr-only">משך מותאם בדקות</span>
              <input
                inputMode="numeric"
                placeholder={isCustom ? String(data.prefs.minutes) : 'אחר'}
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
          <div className="row-ghost">
            <button className="btn-ghost" onClick={() => openPanel('main')}><IconBack size={16} />חזרה</button>
            {confirmReset ? (
              <button className="btn-ghost is-danger" onClick={() => { dispatch({ type: 'resetAll' }); openPanel('main'); }}>
                למחוק הכול, כולל האוסף?
              </button>
            ) : (
              <button className="btn-ghost" onClick={() => setConfirmReset(true)}>ניקוי זיכרון</button>
            )}
          </div>
        </div>
      );
    }

    // main
    if (current) {
      return (
        <FocusAction
          key={current.id}
          action={current}
          timer={timer}
          remainingMs={remainingMs}
          minutes={data.prefs.minutes}
          phase={phase}
          onStart={() => dispatch({ type: 'timerStart' })}
          onPause={() => dispatch({ type: 'timerPause' })}
          onResume={() => dispatch({ type: 'timerResume' })}
          onExtend={() => dispatch({ type: 'timerExtend' })}
          onDone={markDone}
          onStuck={stuck}
        />
      );
    }

    if (tomorrowReady && data.tomorrow) {
      return (
        <div className="note enter">
          <p className="kicker">הנקודה הראשונה שלך מוכנה.</p>
          <h1 className="action-title" dir="auto">{data.tomorrow.actions[0].title}</h1>
          <button className="btn-primary" onClick={() => dispatch({ type: 'activateTomorrow' })}>
            <IconPlay size={16} />
            מתחילים
          </button>
        </div>
      );
    }

    return (
      <CaptureBox
        heading="מה צריך לעשות?"
        placeholder={'לעדכן את קורות החיים\nלשלוח חשבונית לעומרי'}
        submitLabel="לצעד הראשון"
        onSubmit={(t) => plan(t, 'now')}
      />
    );
  };

  if (!hydrated) return <div className="app"><Backdrop /></div>;

  const hasNext = !!data.sequence;

  return (
    <div className={`app${running ? ' is-focusing' : ''}`}>
      <Backdrop />

      <header className="topbar">
        <button className="logo" dir="ltr" onClick={() => openPanel('main')} aria-label="focal point — חזרה למיקוד">
          focal point<span className="logo-dot" />
        </button>
      </header>

      <main className="stage">
        {/* Desktop: sequence progress (left) */}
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

        <section className="center">
          <p className="caption" aria-live="polite">{caption}</p>
          <button
            className={`icon-btn menu-btn${panel === 'menu' ? ' is-on' : ''}`}
            aria-label={panel === 'menu' ? 'סגירת התפריט' : 'תפריט'}
            aria-expanded={panel === 'menu'}
            onClick={() => openPanel(panel === 'menu' ? 'main' : 'menu')}
            disabled={!!busy}
          >
            <IconMenu size={22} />
          </button>

          <FocusCircle fractionLeft={panel === 'main' ? fractionLeft : null} busy={!!busy}>
            <div className="swap" key={`${panel}-${busy ?? ''}-${current?.id ?? 'none'}-${phase}`}>
              {renderCircle()}
            </div>
          </FocusCircle>

          <div className="below">
            {panel === 'main' && seq && (
              <div className="dots" aria-label={`צעד ${seq.index + 1} מתוך ${seq.actions.length}`}>
                {seq.actions.map((a, i) => (
                  <span key={a.id} className={`dot${i < seq.index ? ' is-done' : i === seq.index ? ' is-current' : ''}`} />
                ))}
                <span className="dots-count">{Math.min(seq.index + 1, seq.actions.length)} / {seq.actions.length}</span>
              </div>
            )}
            {panel === 'main' && !seq && !tomorrowReady && !busy && (
              <button className="btn-link" onClick={() => openPanel('tomorrow')}>
                <IconMoon size={16} />
                להכין את מחר
              </button>
            )}
          </div>
        </section>

        {/* Desktop: artwork progress (right) */}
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
          hasNext={hasNext}
          onContinue={() => {
            dispatch({ type: 'clearReveal' });
            setPanel('main');
          }}
        />
      )}

      {collectionOpen && (
        <CollectionOverlay current={data.artwork} collection={data.collection} onClose={() => setCollectionOpen(false)} />
      )}

      {showIntro && <Intro returning={data.introSeen} onDone={finishIntro} />}
    </div>
  );
}
