'use client';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { artworkLabel } from '@/lib/artwork';
import { decompose } from '@/lib/decompose';
import { useNow, useSpeech, useWakeLock } from '@/lib/hooks';
import { PALETTES, Palette, rgba, timerPalette } from '@/lib/palette';
import { freshData, loadData, localDate, rootReducer, saveData, toActions, tomorrowDate } from '@/lib/state';
import { beacon, getCode, pull, push } from '@/lib/sync';
import { AppData, TILE_COUNT } from '@/lib/types';
import ArtworkView from './ArtworkView';
import {
  IconArrow, IconBack, IconCheck, IconClose, IconMenu, IconMic, IconMoon, IconPause, IconPlay, IconRefresh, IconStuck,
} from './Icons';
import Planet from './Planet';

type Panel = 'main' | 'menu' | 'add' | 'tomorrow' | 'settings';
type Busy = null | 'plan' | 'stuck' | 'tomorrow';
type Boot = 'dot' | 'wipe' | 'grow' | 'done';

const IS_DEV = process.env.NODE_ENV !== 'production';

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

/* ───────── app ───────── */

export default function FocalPointApp() {
  const [data, dispatch] = useReducer(rootReducer, undefined, () => freshData());
  const [hydrated, setHydrated] = useState(false);
  const [boot, setBoot] = useState<Boot>('dot');
  const [panel, setPanel] = useState<Panel>('main');
  const [busy, setBusy] = useState<Busy>(null);
  const [phase, setPhase] = useState<'idle' | 'done'>('idle');
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | 'clear' | 'reset'>(null);
  const [tomorrowSaved, setTomorrowSaved] = useState(false);
  const [draft, setDraft] = useState('');
  const [customMin, setCustomMin] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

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
    const res = await decompose(text, 'plan');
    setBusy(null);
    if (!res.ok || !res.actions.length) return say('Nothing to do found there. Try putting it another way.');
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
    const res = await decompose(current.title, 'stuck', context);
    setBusy(null);
    if (!res.ok || res.actions.length < 2) return say('Couldn’t make it smaller right now. Try just 2 minutes.');
    dispatch({ type: 'stuck', actions: toActions(res.actions) });
  };

  const speech = useSpeech((t) => setDraft((prev) => (prev.trim() ? `${prev.trim()} ${t}` : t)));

  // ───────── which palette the planet wears
  let palette: Palette = PALETTES.blue;
  if (busy) palette = PALETTES.teal;
  else if (panel === 'settings') palette = PALETTES.teal;
  else if (panel === 'tomorrow') palette = PALETTES.violet;
  else if (panel === 'main' && current) {
    if (phase === 'done') palette = PALETTES.sage;
    else if (timer.status === 'finished') palette = PALETTES.terra;
    else if (timer.status !== 'idle') palette = timerPalette(fractionLeft);
  } else if (panel === 'main' && !current && tomorrowReady) palette = PALETTES.amber;
  const tint = palette[2];

  const showReveal = !!data.lastReveal;
  const planetStage: 'dot' | 'full' | 'away' =
    boot === 'dot' || boot === 'wipe' ? 'dot' : showReveal || collectionOpen ? 'away' : 'full';

  // ───────── caption above the planet
  let caption = '';
  const overlay = showReveal || collectionOpen;
  if (!firstVisit && !busy && !overlay) {
    if (panel === 'tomorrow') caption = tomorrowSaved ? '' : 'Decide tonight. Begin without thinking tomorrow.';
    else if (panel === 'add') caption = 'Add whatever came up. It joins the line.';
    else if (panel === 'main') {
      if (current) {
        const left = seq!.actions.length - seq!.index;
        caption = left <= 1 ? 'Last step before more of the artwork is revealed.' : `${left} more steps to reveal more of the artwork.`;
      } else if (tomorrowReady) caption = 'You decided yesterday. Now just begin.';
      else caption = 'Write it all down. We’ll start with one small step.';
    }
  }

  // ───────── what lives inside the planet
  const renderPlanet = () => {
    if (firstVisit) {
      return (
        <>
          <div className="kicker">focal point</div>
          <h1 className="title-lg">One thing at a time.</h1>
          <p className="body">Write down what needs doing. Focal Point breaks it into small steps and keeps you facing the one in front of you.</p>
        </>
      );
    }

    if (busy) {
      return (
        <>
          <span className="pulse-dot" aria-hidden />
          <p className="body-md" role="status">
            One moment.
            <br />
            {busy === 'stuck' ? 'Making it smaller.' : 'Breaking it into steps.'}
          </p>
        </>
      );
    }

    if (panel === 'menu') {
      const items: [string, () => void][] = [];
      if (current) items.push(['Back to focus', () => openPanel('main')]);
      items.push(['Add tasks', () => openPanel('add')]);
      items.push(['Prepare tomorrow', () => openPanel('tomorrow')]);
      items.push(['Artwork & collection', () => { setCollectionOpen(true); openPanel('main'); }]);
      items.push(['Your pace', () => openPanel('settings')]);
      if (current || data.backlog.length)
        items.push(
          confirm === 'clear'
            ? ['Clear all steps?', () => { dispatch({ type: 'clearTasks' }); openPanel('main'); }]
            : ['Start over', () => setConfirm('clear')],
        );
      return (
        <nav className="menu" aria-label="Menu">
          {items.map(([label, fn], i) => (
            <button key={label} onClick={fn} className={i === 0 ? 'is-first' : ''}>
              {label}
            </button>
          ))}
        </nav>
      );
    }

    if (panel === 'settings') {
      const opts = [3, 5, 10];
      const isCustom = !opts.includes(data.prefs.minutes);
      return (
        <>
          <h1 className="title">Your pace.</h1>
          <div className="kicker">How long is each focal point?</div>
          <div className="chips" role="radiogroup" aria-label="Focus length">
            {opts.map((m) => (
              <button key={m} role="radio" aria-checked={data.prefs.minutes === m} className={`chip${data.prefs.minutes === m ? ' is-on' : ''}`} onClick={() => dispatch({ type: 'setMinutes', minutes: m })}>
                {m}′
              </button>
            ))}
            <label className={`chip chip-other${isCustom ? ' is-on' : ''}`}>
              <span className="sr-only">Custom minutes</span>
              <input
                inputMode="numeric"
                placeholder={isCustom ? `${data.prefs.minutes}′` : 'Other'}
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
            <Ghost label="Back" icon={<IconBack />} onClick={() => openPanel('main')} />
            {confirm === 'reset' ? (
              <Ghost label="Erase everything?" icon={<IconRefresh />} onClick={() => { dispatch({ type: 'resetAll' }); openPanel('main'); }} />
            ) : (
              <Ghost label="Clear memory" icon={<IconRefresh />} onClick={() => setConfirm('reset')} />
            )}
          </div>
        </>
      );
    }

    if (panel === 'tomorrow' && tomorrowSaved) {
      return (
        <>
          <h1 className="title">Tomorrow is ready.</h1>
          <p className="body">In the morning your first point will be waiting here. No planning again.</p>
          <div className="row">
            <Ghost label="Back" icon={<IconBack />} onClick={() => openPanel('main')} />
          </div>
        </>
      );
    }

    if (panel === 'add' || panel === 'tomorrow' || (!current && !tomorrowReady)) {
      const isTomorrow = panel === 'tomorrow';
      const heading = isTomorrow ? 'What’s waiting tomorrow?' : panel === 'add' ? 'What else?' : 'What needs doing?';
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
            placeholder={isTomorrow ? 'Send Dana the proposal, call the doctor…' : 'Update my CV, call the insurance about the car, send Omri the invoice…'}
          />
          <Pill
            type="submit"
            label={isTomorrow ? 'Save for tomorrow' : panel === 'add' ? 'Add' : 'To the first step'}
            icon={isTomorrow ? <IconMoon size={15} /> : <IconArrow />}
            tint={tint}
            disabled={!draft.trim()}
          />
          <div className="row">
            {panel !== 'main' && <Ghost label="Back" icon={<IconBack />} onClick={() => openPanel('main')} />}
            {speech.supported && <Ghost label={speech.listening ? 'Listening…' : 'Voice'} icon={<IconMic />} onClick={speech.toggle} pressed={speech.listening} />}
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
            <h1 className="title-lg">Done.</h1>
            <div className="kicker">{left === 0 ? 'Sequence complete' : left === 1 ? '1 step left' : `${left} steps left`}</div>
          </>
        );
      }
      const st = timer.status;
      if (st === 'running' || st === 'paused') {
        return (
          <>
            <div className="task-sm">{current.title}</div>
            <div className={`clock${st === 'paused' ? ' is-paused' : ''}`}>{fmt(remainingMs)}</div>
            <Pill label="Done it" icon={<IconCheck />} tint={tint} onClick={markDone} />
            <div className="row">
              {st === 'running' ? (
                <Ghost label="Pause" icon={<IconPause />} onClick={() => dispatch({ type: 'timerPause' })} />
              ) : (
                <Ghost label="Resume" icon={<IconPlay size={14} stroke={1.6} />} onClick={() => dispatch({ type: 'timerResume' })} />
              )}
              <Ghost label="I’m stuck" icon={<IconStuck />} onClick={stuck} />
            </div>
          </>
        );
      }
      if (st === 'finished') {
        return (
          <>
            <div className="kicker is-solid">Time’s up.</div>
            <h1 className="title">{current.title}</h1>
            <Pill label="Finished" icon={<IconCheck />} tint={tint} onClick={markDone} />
            <div className="row">
              <Ghost label={`${data.prefs.minutes} more min`} icon={<IconPlay size={14} stroke={1.6} />} onClick={() => dispatch({ type: 'timerExtend' })} />
              <Ghost label="I’m stuck" icon={<IconStuck />} onClick={stuck} />
            </div>
          </>
        );
      }
      return (
        <>
          <div className="kicker">Just this, now.</div>
          <h1 className="title">{current.title}</h1>
          <Pill label={`Start · ${data.prefs.minutes} min`} icon={<IconPlay />} tint={tint} onClick={() => dispatch({ type: 'timerStart' })} />
          <div className="row">
            <Ghost label="Already done" icon={<IconCheck size={14} stroke={1.6} />} onClick={markDone} />
            <Ghost label="I’m stuck" icon={<IconStuck />} onClick={stuck} />
          </div>
        </>
      );
    }

    // morning: yesterday's plan is ready
    return (
      <>
        <div className="kicker">Your first point is ready.</div>
        <h1 className="title">{data.tomorrow!.actions[0].title}</h1>
        <Pill label="Let’s begin" icon={<IconPlay />} tint={tint} onClick={() => dispatch({ type: 'activateTomorrow' })} />
      </>
    );
  };

  const contentKey = `${firstVisit}-${panel}-${busy ?? ''}-${current?.id ?? 'none'}-${phase}-${timer.status === 'idle' ? 'i' : timer.status === 'finished' ? 'f' : 'r'}-${tomorrowSaved}-${confirm}`;
  const ready = boot === 'done' && hydrated;
  const showDots = panel === 'main' && !busy && !overlay && seq && current;

  return (
    <div className={`app${ready ? ' is-ready' : ''}`}>
      <svg className="grain" aria-hidden>
        <filter id="grain-f">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain-f)" />
      </svg>

      {/* load animation: the name beside the point, wiped away left → right */}
      <div className={`boot-name${boot !== 'dot' ? ' is-wiped' : ''}`} aria-hidden={boot !== 'dot'}>
        focal point
      </div>

      <header className="top">
        {!firstVisit ? (
          <button className="brand" onClick={() => openPanel('main')} aria-label="focal point, back to focus">
            <span className="brand-dot" />
            focal point
          </button>
        ) : (
          <span />
        )}
        <button
          className={`menu-btn${panel === 'menu' ? ' is-on' : ''}`}
          aria-label={panel === 'menu' ? 'Close menu' : 'Menu'}
          aria-expanded={panel === 'menu'}
          onClick={() => openPanel(panel === 'menu' ? 'main' : 'menu')}
          disabled={!!busy}
        >
          {panel === 'menu' ? <IconClose /> : <IconMenu />}
        </button>
      </header>

      <p className="caption" key={caption} aria-live="polite">{caption}</p>

      <Planet palette={palette} stage={planetStage} ring={panel === 'main' && current && phase === 'idle' && (timer.status === 'running' || timer.status === 'paused') ? fractionLeft : null}>
        {hydrated && (
          <div className="swap" key={contentKey}>
            {renderPlanet()}
          </div>
        )}
      </Planet>

      {showDots && (
        <div className="dots" aria-label={`Step ${seq!.index + 1} of ${seq!.actions.length}`}>
          <span className="dots-label">{Math.min(seq!.index + 1 + (phase === 'done' ? 1 : 0), seq!.actions.length)} of {seq!.actions.length}</span>
          {seq!.actions.map((a, i) => (
            <span key={a.id} className={`dot${i <= seq!.index + (phase === 'done' ? 1 : 0) ? ' is-on' : ''}`} />
          ))}
        </div>
      )}

      {firstVisit && (
        <div className="below">
          <Pill label="Begin" icon={<IconArrow />} tint={PALETTES.blue[2]} onClick={() => dispatch({ type: 'introSeen' })} />
        </div>
      )}

      {!firstVisit && !overlay && panel === 'main' && !busy && !current && !tomorrowReady && (
        <div className="bottom-link">
          <Ghost label="Prepare tomorrow" icon={<IconMoon />} dark onClick={() => openPanel('tomorrow')} />
        </div>
      )}

      {data.lastReveal && (
        <section className="layer reveal" aria-labelledby="reveal-title">
          <div className="layer-head">
            <div className="eyebrow">{artworkLabel(data.lastReveal.artwork.number)} · {data.lastReveal.artwork.revealed.length} / {TILE_COUNT}</div>
            <h1 id="reveal-title" className="layer-title">{data.lastReveal.completed ? 'Artwork complete.' : 'Streak complete.'}</h1>
            <p className="layer-sub">{data.lastReveal.completed ? 'It’s in your collection. A new one is waiting.' : 'Another part of the artwork is revealed.'}</p>
          </div>
          <div className="reveal-art">
            <ArtworkView artwork={data.lastReveal.artwork} animateTiles={data.lastReveal.newTiles} size={320} />
          </div>
          <div className="reveal-cta">
            <Pill
              label={data.sequence ? 'Next point' : 'What else?'}
              icon={<IconArrow />}
              tint={PALETTES.blue[2]}
              onClick={() => {
                dispatch({ type: 'clearReveal' });
                setPanel('main');
              }}
            />
          </div>
        </section>
      )}

      {collectionOpen && (
        <section className="layer collection" aria-labelledby="col-title">
          <div className="layer-head">
            <div className="eyebrow">{artworkLabel(data.artwork.number)} · {data.artwork.revealed.length} / {TILE_COUNT}</div>
            <h1 id="col-title" className="layer-title">Collection.</h1>
            <p className="layer-sub">Every artwork here was made of moments of focus.</p>
          </div>
          <div className="col-current">
            <ArtworkView artwork={data.artwork} size={220} />
            <p className="layer-sub">In progress</p>
          </div>
          {data.collection.length > 0 ? (
            <ul className="col-grid">
              {data.collection.map((a) => (
                <li key={a.id}>
                  <ArtworkView artwork={a} size={140} />
                  <span className="eyebrow">{artworkLabel(a.number)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="layer-sub col-empty">Finished artworks will gather here.</p>
          )}
          <div className="reveal-cta">
            <Pill label="Back to focus" icon={<IconArrow />} tint={PALETTES.blue[2]} onClick={() => setCollectionOpen(false)} />
          </div>
        </section>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
