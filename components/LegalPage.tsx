import Link from 'next/link';
import { ReactNode } from 'react';
import { SITE } from '@/lib/legal/site';

/** A plain, readable page for terms / privacy / refunds / pricing: English first, then Hebrew. */
export default function LegalPage({ title, titleHe, en, he }: { title: string; titleHe: string; en: ReactNode; he: ReactNode }) {
  return (
    <main className="legal">
      <nav className="legal-nav" dir="ltr">
        <Link href="/" className="brand logotype"><span className="brand-dot" />focal point</Link>
        <span className="legal-links">
          <Link href="/pricing">Pricing</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/refunds">Refunds</Link>
        </span>
      </nav>
      <article lang="en" dir="ltr">
        <h1>{title}</h1>
        <p className="legal-meta">Last updated: {SITE.updated}</p>
        {en}
      </article>
      <hr />
      <article lang="he" dir="rtl">
        <h1>{titleHe}</h1>
        <p className="legal-meta">עודכן לאחרונה: {SITE.updated}</p>
        {he}
      </article>
    </main>
  );
}
