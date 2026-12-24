import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { SITE } from '@/lib/legal/site';

export const metadata: Metadata = { title: 'Refund policy · Focal Point' };

export default function Page() {
  const s = SITE;
  return (
    <LegalPage
      title="Refund policy"
      titleHe="מדיניות החזרים"
      en={
        <>
          <p>Focal Point Plus is sold through Paddle.com, our Merchant of Record.</p>
          <h2>{s.refundDays}-day refund</h2>
          <p>If Plus isn&apos;t right for you, ask for a full refund within {s.refundDays} days of your first payment, or of a renewal, and you&apos;ll get it. No questions asked.</p>
          <h2>How to ask</h2>
          <p>Reply to your Paddle receipt, use the link at <a href="https://paddle.net">paddle.net</a>, or write to <a href={`mailto:${s.contact}`}>{s.contact}</a> with the email you paid with.</p>
          <h2>Cancelling</h2>
          <p>You can cancel at any time. Plus stays active until the end of the period you paid for, and you won&apos;t be charged again. Your steps and paintings stay saved on the free plan.</p>
          <p>This policy doesn&apos;t limit any rights you have under the consumer law where you live.</p>
        </>
      }
      he={
        <>
          <p>Focal Point Plus נמכר דרך Paddle.com, הגורם המוכר (Merchant of Record).</p>
          <h2>החזר תוך {s.refundDays} יום</h2>
          <p>אם Plus לא מתאים, אפשר לבקש החזר מלא תוך {s.refundDays} יום מהתשלום הראשון או מחידוש, ותקבלו אותו. בלי שאלות.</p>
          <h2>איך מבקשים</h2>
          <p>עונים לקבלה מ-Paddle, משתמשים בקישור ב-<a href="https://paddle.net">paddle.net</a>, או כותבים ל-<a href={`mailto:${s.contact}`}>{s.contact}</a> מהמייל שאיתו שילמתם.</p>
          <h2>ביטול</h2>
          <p>אפשר לבטל בכל רגע. Plus נשאר פעיל עד סוף התקופה ששולמה, ולא יהיה חיוב נוסף. הצעדים והציורים נשארים שמורים בתוכנית החינמית.</p>
          <p>המדיניות הזו לא גורעת מזכויות שיש לכם לפי חוק הגנת הצרכן, כולל ביטול עסקה לפי הדין בישראל.</p>
        </>
      }
    />
  );
}
