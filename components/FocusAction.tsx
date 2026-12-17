'use client';
import { Action, TimerState } from '@/lib/types';
import { IconCheck, IconPause, IconPlay, IconSplit } from './Icons';

type Props = {
  action: Action;
  timer: TimerState;
  remainingMs: number;
  minutes: number;
  phase: 'idle' | 'done';
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onExtend: () => void;
  onDone: () => void;
  onStuck: () => void;
};

export const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function FocusAction(p: Props) {
  if (p.phase === 'done') {
    return (
      <div className="done-mark" role="status">
        <span className="done-check"><IconCheck size={34} /></span>
        <p>בוצע.</p>
      </div>
    );
  }

  const { status } = p.timer;
  const long = p.action.title.length > 42;
  const titleClass = `action-title${status === 'running' || status === 'paused' ? ' is-compact' : ''}${long ? ' is-long' : ''}`;

  return (
    <div className="action enter" key={p.action.id}>
      {status === 'idle' && <p className="kicker">רק זה, עכשיו.</p>}
      {status === 'finished' && <p className="kicker is-warm">הזמן נגמר.</p>}

      <h1 className={titleClass} dir="auto">{p.action.title}</h1>

      {(status === 'running' || status === 'paused') && (
        <p className={`countdown${status === 'paused' ? ' is-paused' : ''}`} aria-live="off">
          <span className="sr-only">זמן שנותר </span>
          {fmt(p.remainingMs)}
        </p>
      )}

      {status === 'idle' && (
        <>
          <button className="btn-primary" onClick={p.onStart}>
            <IconPlay size={16} />
            להתחיל · {p.minutes} דקות
          </button>
          <div className="row-ghost">
            <button className="btn-ghost" onClick={p.onDone}><IconCheck size={17} />כבר עשיתי</button>
            <button className="btn-ghost" onClick={p.onStuck}><IconSplit size={17} />נתקעתי</button>
          </div>
        </>
      )}

      {(status === 'running' || status === 'paused') && (
        <>
          <button className="btn-primary" onClick={p.onDone}>
            <IconCheck size={18} />
            עשיתי את זה
          </button>
          <div className="row-ghost">
            {status === 'running' ? (
              <button className="btn-ghost" onClick={p.onPause}><IconPause size={17} />הפסקה</button>
            ) : (
              <button className="btn-ghost" onClick={p.onResume}><IconPlay size={15} />להמשיך</button>
            )}
            <button className="btn-ghost" onClick={p.onStuck}><IconSplit size={17} />נתקעתי</button>
          </div>
        </>
      )}

      {status === 'finished' && (
        <>
          <button className="btn-primary" onClick={p.onDone}>
            <IconCheck size={18} />
            סיימתי
          </button>
          <div className="row-ghost">
            <button className="btn-ghost" onClick={p.onExtend}><IconPlay size={15} />עוד {p.minutes} דקות</button>
            <button className="btn-ghost" onClick={p.onStuck}><IconSplit size={17} />נתקעתי</button>
          </div>
        </>
      )}
    </div>
  );
}
