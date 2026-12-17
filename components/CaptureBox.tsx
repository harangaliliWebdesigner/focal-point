'use client';
import { useEffect, useRef, useState } from 'react';
import { useSpeech } from '@/lib/hooks';
import { IconForward, IconMic } from './Icons';

type Props = {
  heading: string;
  placeholder: string;
  submitLabel: string;
  onSubmit: (text: string) => void;
  secondary?: { label: string; onClick: () => void };
  autoFocus?: boolean;
};

export default function CaptureBox({ heading, placeholder, submitLabel, onSubmit, secondary, autoFocus }: Props) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  const speech = useSpeech((t) => setText((prev) => (prev.trim() ? `${prev.trim()}\n${t}` : t)));

  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    speech.stop();
    onSubmit(t);
  };

  return (
    <form
      className="capture enter"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h2 className="circle-heading">{heading}</h2>
      <label className="sr-only" htmlFor="dump">{heading}</label>
      <textarea
        id="dump"
        ref={ref}
        dir="auto"
        rows={3}
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
        }}
      />
      <button type="submit" className="btn-primary" disabled={!text.trim()}>
        {submitLabel}
        <IconForward size={18} />
      </button>
      <div className="row-ghost">
        {speech.supported && (
          <button type="button" className={`btn-ghost${speech.listening ? ' is-listening' : ''}`} onClick={speech.toggle} aria-pressed={speech.listening}>
            <IconMic size={17} />
            {speech.listening ? 'מקשיב…' : 'בקול'}
          </button>
        )}
        {secondary && (
          <button type="button" className="btn-ghost" onClick={secondary.onClick}>
            {secondary.label}
          </button>
        )}
      </div>
    </form>
  );
}
