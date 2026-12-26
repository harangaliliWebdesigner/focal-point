'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Text steps down through these sizes as it gets longer; after the last one it scrolls (never below 16 px). */
const SIZES: [number, number][] = [
  [28, 34],
  [22, 28],
  [18, 24],
];

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  /** Examples typed and erased in the empty field, one after another, until the person starts writing. */
  examples: string[];
};

/**
 * The brain-dump field: no box, just big centred text inside the planet. It shrinks as it fills,
 * then scrolls with soft fades at the edges. While empty, example tasks type themselves in.
 */
export default function CaptureField({ id, label, value, onChange, onSubmit, examples }: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const example = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  const [exSize, setExSize] = useState(0);
  const [fade, setFade] = useState<[boolean, boolean]>([false, false]);
  const prevLen = useRef(0);
  const [writing, setWriting] = useState(false);
  const [typed, setTyped] = useState(examples[0] ?? '');
  const [resting, setResting] = useState(true);

  // Picks the largest size that fits, then pads top and bottom equally so the words sit on the
  // circle's centre and grow outward from it, up and down at once.
  const fit = (el: HTMLElement) => {
    el.style.paddingTop = '0px';
    el.style.paddingBottom = '0px';
    const box = el.clientHeight;
    // an element reports at least its own height, so measure its words with the box collapsed
    const measure = () => {
      el.style.height = '0px';
      const h = el.scrollHeight;
      el.style.height = '';
      return h;
    };
    const empty = el instanceof HTMLTextAreaElement && !el.value;
    let s = 0;
    let lines = 0;
    for (; s < SIZES.length; s++) {
      el.style.fontSize = SIZES[s][0] + 'px';
      el.style.lineHeight = SIZES[s][1] + 'px';
      lines = empty ? SIZES[s][1] : measure();
      if (lines <= box - 4) break;
    }
    s = Math.min(s, SIZES.length - 1);
    const pad = Math.max(0, Math.floor((box - lines) / 2));
    el.style.paddingTop = pad + 'px';
    el.style.paddingBottom = pad + 'px';
    return s;
  };
  const updateFade = () => {
    const el = input.current;
    if (!el) return;
    const top = el.scrollTop > 2;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    if (top !== fade[0] || bottom !== fade[1]) setFade([top, bottom]);
  };

  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    setSize(fit(el));
    // Text added at the end (typing, or voice while the field is not focused) is followed:
    // the size steps down first, then the box scrolls so the newest words stay in view.
    const grew = value.length > prevLen.current;
    prevLen.current = value.length;
    const atEnd = document.activeElement !== el || el.selectionEnd === el.value.length;
    if (el.scrollHeight > el.clientHeight + 2) {
      if (grew && atEnd) el.scrollTop = el.scrollHeight;
    } else el.scrollTop = 0;
    updateFade();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useLayoutEffect(() => {
    if (example.current) setExSize(fit(example.current));
  }, [typed]);

  // the typing examples
  const showExamples = !writing && !value;
  useEffect(() => {
    if (!showExamples || !examples.length) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    setTyped(examples[0]);
    setResting(true);
    if (still) return;
    const erase = (txt: string) => {
      const left = txt.slice(0, -1);
      setTyped(left);
      setResting(left === '');
      if (left) timer = setTimeout(() => erase(left), left.length > 30 ? 18 : 35);
      else {
        i = (i + 1) % examples.length;
        timer = setTimeout(() => type(1), 600);
      }
    };
    const type = (count: number) => {
      const full = examples[i];
      const done = count >= full.length;
      setTyped(full.slice(0, count));
      setResting(done);
      timer = done ? setTimeout(() => erase(full), 1800) : setTimeout(() => type(count + 1), 65 + Math.random() * 60);
    };
    timer = setTimeout(() => erase(examples[0]), 1800);
    return () => clearTimeout(timer);
  }, [showExamples, examples]);


  return (
    <div className="capture-field">
      <label htmlFor={id} className="capture-label">{label}</label>
      <div className="capture-box">
        {showExamples && (
          <div
            ref={example}
            className="capture-example"
            aria-hidden
            dir="auto"
            style={{ fontSize: SIZES[exSize][0], lineHeight: `${SIZES[exSize][1]}px` }}
          >
            {typed}
            <span className={`caret${resting ? ' is-resting' : ''}`} />
          </div>
        )}
        <textarea
          ref={input}
          id={id}
          dir="auto"
          value={value}
          enterKeyHint="go"
          onChange={(e) => onChange(e.target.value)}
          onScroll={updateFade}
          onFocus={() => setWriting(true)}
          onBlur={(e) => !e.target.value.trim() && setWriting(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onSubmit();
          }}
          style={{ fontSize: SIZES[size][0], lineHeight: `${SIZES[size][1]}px` }}
        />
      </div>
    </div>
  );
}
