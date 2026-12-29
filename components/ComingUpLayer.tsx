'use client';
import { Dict, Lang } from '@/lib/i18n';
import { TomorrowPlan } from '@/lib/types';
import { IconClose, WIconBack, WIconPlay } from './Icons';
import { BIconLater } from './Icons';

type Props = {
  t: Dict;
  lang: Lang;
  plans: TomorrowPlan[];
  onStart: (id: string) => void;
  onRemove: (id: string) => void;
  onEdit: (id: string) => void;
  onSchedule: () => void;
  onClose: () => void;
  leaving?: boolean;
};

/** Coming up: every scheduled streak, earliest first. Each can start now or be removed. */
export default function ComingUpLayer({ t, lang, plans, onStart, onRemove, onEdit, onSchedule, onClose, leaving }: Props) {
  const loc = lang === 'he' ? 'he-IL' : 'en-GB';
  const when = (p: TomorrowPlan) => {
    const d = new Date(`${p.forDate}T${p.at ?? '00:00'}`);
    const day = d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
    return p.at ? `${day} · ${d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' })}` : day;
  };

  return (
    <section className={`layer coming-layer on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="coming-title">
      <div className="layer-head">
        <h1 id="coming-title" className="layer-title">{t.comingUp}</h1>
        <p className="layer-sub">{t.comingUpSub}</p>
      </div>

      {plans.length ? (
        <ul className="coming-list">
          {plans.map((p) => (
            <li key={p.id} className="coming-item">
              <div className="coming-text">
                <span className="coming-when">{when(p)}</span>
                <span className="coming-first" dir="auto">{p.actions[0]?.title}</span>
                <span className="coming-count">{t.planSteps(p.actions.length)}</span>
              </div>
              <button type="button" className="coming-btn" aria-label={`${t.editPlan}: ${p.actions[0]?.title ?? ''}`} onClick={() => onEdit(p.id!)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 20h4L19 9l-4-4L4 16Z" />
                  <path d="M13.5 6.5l4 4" />
                </svg>
              </button>
              <button type="button" className="coming-btn" aria-label={`${t.startNow}: ${p.actions[0]?.title ?? ''}`} onClick={() => onStart(p.id!)}>
                <WIconPlay size={22} stroke={2} />
              </button>
              <button type="button" className="coming-btn" aria-label={`${t.removePlan}: ${p.actions[0]?.title ?? ''}`} onClick={() => onRemove(p.id!)}>
                <IconClose size={18} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="coming-empty">{t.comingUpEmpty}</p>
      )}

      <div className="layer-foot">
        <button type="button" className="layer-btn" aria-label={t.back} onClick={onClose}>
          <WIconBack />
        </button>
        <button type="button" className="later-save coming-new" onClick={onSchedule}>
          <BIconLater size={20} />
          {t.scheduleNew}
        </button>
      </div>
    </section>
  );
}
