'use client';
import { Dict, Lang } from '@/lib/i18n';
import { IconArrow } from './Icons';

type Props = {
  t: Dict;
  lang: Lang;
  onStart: () => void;
  leaving?: boolean;
};

/**
 * Welcome: what Focal Point does, in three short lines, with a short looping clip of the real app
 * (writing tasks → a moment of thinking → the first small step). First visit only; the ? in the header reopens it.
 */
export default function WelcomeLayer({ t, lang, onStart, leaving }: Props) {
  return (
    <section className={`layer welcome-layer on-fill${leaving ? ' is-leaving' : ''}`} aria-labelledby="welcome-title">
      <div className="welcome-inner">
        <h1 id="welcome-title" className="welcome-title">
          {t.welcomeTitlePre}
          <bdi>Focal Point</bdi>
        </h1>
        <div className="welcome-clip">
          <video
            key={lang}
            src={`/welcome/demo-${lang}.mp4`}
            poster={`/welcome/poster-${lang}.jpg`}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label={t.welcomeClip}
          />
        </div>
        <div className="welcome-text">
          <p>{t.welcomeL1}</p>
          <p>
            <bdi>Focal Point</bdi>
            {t.welcomeL2}
          </p>
          <p>{t.welcomeL3}</p>
        </div>
        <button type="button" className="later-save welcome-start" onClick={onStart}>
          {t.welcomeStart}
          <IconArrow />
        </button>
      </div>
    </section>
  );
}
