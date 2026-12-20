'use client';
import { Dict } from '@/lib/i18n';

type Props = { t: Dict; canPrompt: boolean; onPrompt: () => void; onClose: () => void };

/** How to put Focal Point on the home screen: one-tap install where the browser offers it, steps otherwise. */
export default function InstallLayer({ t, canPrompt, onPrompt, onClose }: Props) {
  return (
    <section className="layer install" aria-labelledby="install-title">
      <div className="layer-head">
        <h1 id="install-title" className="layer-title">{t.installTitle}</h1>
        <p className="layer-sub">{t.installSub}</p>
      </div>
      {canPrompt && (
        <div className="install-now">
          <button type="button" className="pill" onClick={onPrompt}>{t.installNow}</button>
        </div>
      )}
      <div className="install-cols">
        <div className="install-card">
          <div className="eyebrow">iPhone · iPad</div>
          <ol>
            {t.installIos.map((s) => <li key={s}>{s}</li>)}
          </ol>
        </div>
        <div className="install-card">
          <div className="eyebrow">Android</div>
          <ol>
            {t.installAndroid.map((s) => <li key={s}>{s}</li>)}
          </ol>
        </div>
      </div>
      <div className="reveal-cta">
        <button type="button" className="pill" onClick={onClose}>{t.backToFocus}</button>
      </div>
    </section>
  );
}
