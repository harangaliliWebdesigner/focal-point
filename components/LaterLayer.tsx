'use client';
import { useEffect, useRef, useState } from 'react';
import { Dict, Lang } from '@/lib/i18n';
import { IconClose, WIconBack, WIconDone, WIconNext, WIconVoice } from './Icons';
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
};

const z = (n: number) => String(n).padStart(2, '0');
const dateOf = (d: Date) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;

/**
 * Schedule for later, on the full-screen planet: pick when, say or write what,
 * see the steps it becomes, and save. At that time the first step waits on the planet.
 */
export default function LaterLayer({ t, lang, value, onChange, speech, breakdown, onSave, onClose, leaving }: Props) {
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return dateOf(d);
  });
  const [time, setTime] = useState('09:00');
  const [steps, setSteps] = useState<string[]>([]);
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
      setSteps((prev) => [...prev, ...res]);
      onChange('');
    }
  };

  const save = () => {
    if (!steps.length) return;
    const when = new Date(`${date}T${time || '00:00'}`);
    if (when.getTime() < Date.now() - 60_000) return setNote(t.laterPastTime);
    flash(WIconDone);
    onSave(date, time || '00:00', steps);
  };

  return (
    <section className={`layer later-layer on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="later-title">
      {node}
      <div className="layer-head">
        <h1 id="later-title" className="layer-title">{t.laterTitle}</h1>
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
          {steps.length > 0 && (
            <ol>
              {steps.map((s, i) => (
                <li key={`${i}-${s}`}>
                  <span className="later-n" aria-hidden>{i + 1}</span>
                  <span className="later-step" dir="auto">{s}</span>
                  <button type="button" className="later-del" aria-label={t.laterRemove(s)} onClick={() => setSteps(steps.filter((_, j) => j !== i))}>
                    <IconClose size={18} />
                  </button>
                </li>
              ))}
            </ol>
          )}
          {thinking ? (
            <div className="later-thinking" role="status">
              <span className="pulse-dot" aria-hidden />
              <span>{t.laterThinking}</span>
            </div>
          ) : (
            !steps.length && <p className="later-empty">{t.laterEmpty}</p>
          )}
          {note && <p className="later-note" role="alert">{note}</p>}
        </div>
      </div>

      <div className="layer-foot">
        <button
          type="button"
          className="layer-btn"
          aria-label={t.laterClose}
          onClick={() => {
            flash(WIconBack);
            onClose();
          }}
        >
          <WIconBack />
        </button>
        <button type="button" className="later-save" onClick={save} disabled={!steps.length || thinking}>
          {t.laterSave}
        </button>
      </div>
    </section>
  );
}
