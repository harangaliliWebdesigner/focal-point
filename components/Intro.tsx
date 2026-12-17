'use client';
import { useEffect, useState } from 'react';

export default function Intro({ returning, onDone }: { returning: boolean; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const duration = returning ? 1100 : 3400;

  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), duration);
    const t2 = setTimeout(onDone, duration + 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [duration, onDone]);

  const skip = () => {
    setLeaving(true);
    setTimeout(onDone, 450);
  };

  return (
    <div className={`intro${leaving ? ' is-leaving' : ''}${returning ? ' is-returning' : ''}`} onClick={skip} role="presentation">
      <div className="intro-point" aria-hidden />
      <div className="intro-text">
        <p className="logo intro-logo" dir="ltr">focal point<span className="logo-dot" /></p>
        {!returning && (
          <>
            <h1 className="intro-title">דבר אחד בכל פעם.</h1>
            <p className="intro-sub">
              כותבים מה צריך לעשות.
              <br />
              Focal Point הופך את זה לצעדים קטנים
              <br />
              ומשאיר אותך מול זה שלפניך.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
