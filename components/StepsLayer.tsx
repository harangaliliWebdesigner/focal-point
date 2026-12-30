'use client';
import { useRef, useState } from 'react';
import { Dict } from '@/lib/i18n';
import { Sequence } from '@/lib/types';
import { IconCheck, IconClose, IconGrip, IconPlus, WIconAdd, WIconFocus } from './Icons';
import { useFlash } from './Wheel';

const MAX_VISIBLE = 7;

type Props = {
  t: Dict;
  sequence: Sequence;
  laterCount: number;
  onReorder: (ids: string[]) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  /** Adds a step among the ones ahead, at this position (0 = the current step). */
  onInsert: (title: string, at: number) => void;
  onClose: () => void;
  /** True while the layer fades out before the planet shrinks back. */
  leaving?: boolean;
};

/**
 * Today's streak: the steps of the current sequence as a short list.
 * Only reachable outside a running focus interval, so it never competes with the task itself.
 * Steps ahead can be dragged into a new order, reworded (tap the text) or removed.
 */
export default function StepsLayer({ t, sequence, laterCount, onReorder, onEdit, onDelete, onInsert, onClose, leaving }: Props) {
  const done = sequence.actions.slice(0, sequence.index);
  const aheadAll = sequence.actions.slice(sequence.index);
  const ahead = aheadAll.slice(0, MAX_VISIBLE);
  const hidden = aheadAll.length - ahead.length + laterCount;

  const [drag, setDrag] = useState<null | { from: number; dy: number; h: number }>(null);
  const startY = useRef(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState('');

  const target = drag ? Math.max(0, Math.min(ahead.length - 1, drag.from + Math.round(drag.dy / drag.h))) : -1;

  const onDown = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const li = (e.currentTarget.closest('li') as HTMLElement | null);
    if (!li) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startY.current = e.clientY;
    setDrag({ from: i, dy: 0, h: li.offsetHeight + 8 });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ ...drag, dy: e.clientY - startY.current });
  };
  const onUp = () => {
    if (!drag) return;
    const to = target;
    if (to !== drag.from) {
      const ids = ahead.map((a) => a.id);
      const [moved] = ids.splice(drag.from, 1);
      ids.splice(to, 0, moved);
      onReorder([...ids, ...aheadAll.slice(MAX_VISIBLE).map((a) => a.id)]);
      try {
        navigator.vibrate?.(12);
      } catch {}
    }
    setDrag(null);
  };
  const onKey = (i: number) => (e: React.KeyboardEvent) => {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
    if (to < 0 || to >= ahead.length) return;
    e.preventDefault();
    const ids = ahead.map((a) => a.id);
    const [moved] = ids.splice(i, 1);
    ids.splice(to, 0, moved);
    onReorder([...ids, ...aheadAll.slice(MAX_VISIBLE).map((a) => a.id)]);
  };

  const shiftFor = (i: number) => {
    if (!drag || i === drag.from) return 0;
    if (drag.from < i && i <= target) return -drag.h;
    if (target <= i && i < drag.from) return drag.h;
    return 0;
  };

  const { flash, node: flashNode } = useFlash();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [fresh, setFresh] = useState<string | null>(null);
  const addStep = () => {
    const title = draft.trim();
    if (title) {
      onInsert(title, ahead.length);
      setFresh(title);
      setDraft('');
      try {
        navigator.vibrate?.(10);
      } catch {}
    } else setAdding(false);
  };

  const commit = (id: string) => {
    if (text.trim()) onEdit(id, text);
    setEditing(null);
  };

  return (
    <section className={`layer steps on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="steps-title">
      {flashNode}
      <div className="layer-head">
        <div className="eyebrow">{t.of(Math.min(sequence.index + 1, sequence.actions.length), sequence.actions.length)}</div>
        <h1 id="steps-title" className="layer-title">{t.stepsTitle}</h1>
        <p className="layer-sub">{t.stepsSub}</p>
      </div>

      <ol className="steps-list">
        {done.map((a) => (
          <li key={a.id} className={`step is-done${a.skipped ? ' is-skipped' : ''}`}>
            <span className="step-mark">{a.skipped ? <IconClose size={20} /> : <IconCheck size={20} stroke={2.4} />}</span>
            <span className="step-title" dir="auto">{a.title}</span>
          </li>
        ))}
        {ahead.map((a, i) => {
          const isDragging = drag?.from === i;
          return (
            <li
              key={a.id}
              className={`step${i === 0 ? ' is-current' : ''}${isDragging ? ' is-dragging' : ''}${fresh === a.title && i === ahead.length - 1 ? ' is-fresh' : ''}`}
              style={{ transform: `translateY(${isDragging ? drag!.dy : shiftFor(i)}px)` }}
            >
              <button
                type="button"
                className="step-grip"
                aria-label={t.moveStep(a.title)}
                onPointerDown={onDown(i)}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={onKey(i)}
              >
                <IconGrip size={20} />
              </button>
              {editing === a.id ? (
                <input
                  className="step-input"
                  dir="auto"
                  autoFocus
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onBlur={() => commit(a.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commit(a.id);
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
                    setText(a.title);
                    setEditing(a.id);
                  }}
                >
                  {a.title}
                </button>
              )}
              <button type="button" className="step-del" aria-label={t.removeStep(a.title)} onClick={() => onDelete(a.id)}>
                <IconClose size={18} />
              </button>
            </li>
          );
        })}
        {adding && (
        <li className="step step-new">
            <>
              <span className="step-mark"><IconPlus size={16} /></span>
              <input
                className="step-input"
                dir="auto"
                autoFocus
                value={draft}
                placeholder={t.newStep}
                enterKeyHint="done"
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => {
                  if (draft.trim()) addStep();
                  setAdding(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addStep();
                  if (e.key === 'Escape') {
                    setDraft('');
                    setAdding(false);
                  }
                }}
                aria-label={t.newStep}
              />
            </>
        </li>
        )}
      </ol>
      {adding && <p className="layer-sub steps-more">{t.addStepHint}</p>}
      {hidden > 0 && <p className="layer-sub steps-more">{t.moreLater(hidden)}</p>}

      <div className="layer-foot">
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
        <button
          type="button"
          className="layer-btn"
          aria-label={t.backToFocus}
          onClick={onClose}
        >
          <WIconFocus />
        </button>
      </div>
    </section>
  );
}
