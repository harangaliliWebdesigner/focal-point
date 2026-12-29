'use client';
import type { TomorrowPlan } from '@/lib/types';
import { useEffect, useRef, useState } from 'react';
import { Dict, Lang } from '@/lib/i18n';
import { IconClose, IconGrip, IconPlus, WIconAdd, WIconBack, WIconDone, WIconNext, WIconVoice } from './Icons';
import { useFlash } from './Wheel';

type Props = {
  t: Dict;
  lang: Lang;
  /** The text box shares the app's draft, so voice input lands here too. */
  value: string;
  onChange: (v: string) => void;
  speech: { supported: boolean; listening: boolean; toggle: () => void };
  /** Breaks the text into steps; null when nothing usable came back. */
  breakdown: (text: string) => Promise<string[] | null>;
  /** Saves the steps for that day and time (YYYY-MM-DD, HH:MM). */
  onSave: (forDate: string, at: string, steps: string[]) => void;
  onClose: () => void;
  leaving?: boolean;
  /** Link to the list of scheduled streaks. */
  comingUpLabel: string;
  onComingUp: () => void;
  /** A saved streak to edit: its date, time and steps fill the screen. */
  initial?: TomorrowPlan;
};

const z = (n: number) => String(n).padStart(2, '0');
const dateOf = (d: Date) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;

/**
 * Schedule for later, on the full-screen planet: pick when, say or write what,
 * see the steps it becomes, and save. At that time the first step waits on the planet.
 */
export default function LaterLayer({ t, lang, value, onChange, speech, breakdown, onSave, onClose, leaving, comingUpLabel, onComingUp, initial }: Props) {
  const [date, setDate] = useState(() => {
    if (initial) return initial.forDate;
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return dateOf(d);
  });
  const [time, setTime] = useState(initial?.at ?? '09:00');
  const [steps, setSteps] = useState<{ id: number; title: string }[]>(() => (initial?.actions ?? []).map((x, i) => ({ id: i + 1, title: x.title })));
  const nextId = useRef((initial?.actions.length ?? 0) + 1);
  const make = (title: string) => ({ id: nextId.current++, title });
  // reorder by dragging the grip, as in Today's steps
  const [drag, setDrag] = useState<null | { from: number; dy: number; h: number }>(null);
  const startY = useRef(0);
  const target = drag ? Math.max(0, Math.min(steps.length - 1, drag.from + Math.round(drag.dy / drag.h))) : -1;
  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = [...steps];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    setSteps(next);
    try {
      navigator.vibrate?.(12);
    } catch {}
  };
  const shiftFor = (i: number) => {
    if (!drag || i === drag.from) return 0;
    if (drag.from < i && i <= target) return -drag.h;
    if (target <= i && i < drag.from) return drag.h;
    return 0;
  };
  const [editing, setEditing] = useState<number | null>(null);
  const [text, setText] = useState('');
  const commit = (id: number) => {
    if (text.trim()) setSteps((all) => all.map((x) => (x.id === id ? { ...x, title: text.trim() } : x)));
    setEditing(null);
  };
  const [adding, setAdding] = useState(false);
  const [extra, setExtra] = useState('');
  const addStep = () => {
    const title = extra.trim();
    if (title) {
      setSteps((all) => [...all, make(title)]);
      setExtra('');
    } else setAdding(false);
  };
  const [thinking, setThinking] = useState(false);
  const [note, setNote] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const { flash, node } = useFlash();
  const today = dateOf(new Date());

  // the text box grows with its words, up to a few lines
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 148) + 'px';
  }, [value]);

  const run = async () => {
    const text = value.trim();
    if (!text || thinking) return field.current?.focus();
    flash(WIconNext);
    setThinking(true);
    setNote('');
    const res = await breakdown(text);
    setThinking(false);
    if (res && res.length) {
      setSteps((prev) => [...prev, ...res.map(make)]);
      onChange('');
    }
  };

  const save = () => {
    if (!steps.length) return;
    const when = new Date(`${date}T${time || '00:00'}`);
    if (when.getTime() < Date.now() - 60_000) return setNote(t.laterPastTime);
    flash(WIconDone);
    onSave(date, time || '00:00', steps.map((x) => x.title));
  };

  return (
    <section className={`layer later-layer on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="later-title">
      {node}
      <div className="layer-head">
        <h1 id="later-title" className="layer-title">{initial ? t.editStreak : t.laterTitle}</h1>
        <button type="button" className="text-link later-coming" onClick={onComingUp}>
          {comingUpLabel}
        </button>
      </div>

      <div className="later-body">
        <fieldset className="later-when">
          <legend className="later-label">{t.laterWhen}</legend>
          <label className="later-pick">
            <span className="later-label">{t.laterDate}</span>
            <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} lang={lang} />
          </label>
          <label className="later-pick">
            <span className="later-label">{t.laterTime}</span>
            <input type="time" value={time} step={300} onChange={(e) => setTime(e.target.value)} lang={lang} />
          </label>
        </fieldset>

        <div className="later-input">
          <label htmlFor="later-text" className="later-label">{t.laterWhat}</label>
          <div className="later-row">
            <textarea
              id="later-text"
              ref={field}
              rows={1}
              dir="auto"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  run();
                }
              }}
            />
            {speech.supported && (
              <button
                type="button"
                className={`later-icon${speech.listening ? ' is-on' : ''}`}
                aria-label={speech.listening ? t.listening : t.voice}
                aria-pressed={speech.listening}
                onClick={() => {
                  flash(WIconVoice);
                  speech.toggle();
                }}
              >
                <WIconVoice size={26} stroke={1.6} />
              </button>
            )}
            <button type="button" className="later-icon" aria-label={t.laterBreak} onClick={run} disabled={thinking}>
              <WIconNext size={26} stroke={1.6} />
            </button>
          </div>
        </div>

        <div className="later-steps" aria-live="polite">
          {(steps.length > 0 || adding) && (
            <ol className="steps-list later-list">
              {steps.map((x, i) => (
                <li
                  key={x.id}
                  className={`step${drag?.from === i ? ' is-dragging' : ''}`}
                  style={{ transform: `translateY(${drag?.from === i ? drag.dy : shiftFor(i)}px)` }}
                >
                  <button
                    type="button"
                    className="step-grip"
                    aria-label={t.moveStep(x.title)}
                    onPointerDown={(e) => {
                      const li = e.currentTarget.closest('li') as HTMLElement | null;
                      if (!li) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      startY.current = e.clientY;
                      setDrag({ from: i, dy: 0, h: li.offsetHeight });
                    }}
                    onPointerMove={(e) => drag && setDrag({ ...drag, dy: e.clientY - startY.current })}
                    onPointerUp={() => {
                      if (drag) move(drag.from, target);
                      setDrag(null);
                    }}
                    onPointerCancel={() => setDrag(null)}
                    onKeyDown={(e) => {
                      const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
                      if (to < 0 || to >= steps.length) return;
                      e.preventDefault();
                      move(i, to);
                    }}
                  >
                    <IconGrip size={20} />
                  </button>
                  {editing === x.id ? (
                    <input
                      className="step-input"
                      dir="auto"
                      autoFocus
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onBlur={() => commit(x.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commit(x.id);
                        if (e.key === 'Escape') setEditing(null);
                      }}
                      aria-label={t.editStep}
                    />
                  ) : (
                    <button
                      type="button"
                      className="step-title"
                      dir="auto"
                      onClick={() => {
                        setText(x.title);
                        setEditing(x.id);
                      }}
                    >
                      {x.title}
                    </button>
                  )}
                  <button type="button" className="step-del" aria-label={t.laterRemove(x.title)} onClick={() => setSteps(steps.filter((y) => y.id !== x.id))}>
                    <IconClose size={18} />
                  </button>
                </li>
              ))}
              {adding && (
                <li className="step step-new">
                  <span className="step-mark"><IconPlus size={16} /></span>
                  <input
                    className="step-input"
                    dir="auto"
                    autoFocus
                    value={extra}
                    placeholder={t.newStep}
                    enterKeyHint="done"
                    onChange={(e) => setExtra(e.target.value)}
                    onBlur={() => {
                      if (extra.trim()) addStep();
                      setAdding(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addStep();
                      if (e.key === 'Escape') {
                        setExtra('');
                        setAdding(false);
                      }
                    }}
                    aria-label={t.newStep}
                  />
                </li>
              )}
            </ol>
          )}
          {thinking ? (
            <div className="later-thinking" role="status">
              <span className="pulse-dot" aria-hidden />
              <span>{t.laterThinking}</span>
            </div>
          ) : (
            !steps.length && !adding && <p className="later-empty">{t.laterEmpty}</p>
          )}
          {note && <p className="later-note" role="alert">{note}</p>}
        </div>
      </div>

      <div className="layer-foot">
        <button
          type="button"
          className="layer-btn"
          aria-label={t.laterClose}
          onClick={onClose}
        >
          <WIconBack />
        </button>
        <button
          type="button"
          className="layer-btn"
          aria-label={t.addStep}
          aria-expanded={adding}
          onClick={() => {
            flash(WIconAdd);
            setAdding(true);
          }}
        >
          <WIconAdd />
        </button>
        <button type="button" className="later-save" onClick={save} disabled={!steps.length || thinking}>
          {t.laterSave}
        </button>
      </div>
    </section>
  );
}
