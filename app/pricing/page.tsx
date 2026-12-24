import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { SITE } from '@/lib/legal/site';

export const metadata: Metadata = { title: 'Pricing · Focal Point' };

export default function Page() {
  const s = SITE;
  return (
    <LegalPage
      title="Pricing"
      titleHe="מחירים"
      en={
        <>
          <p>Focal Point helps you do one thing at a time: write down what needs doing, and it breaks it into small steps you can start right away.</p>
          <h2>Free</h2>
          <ul>
            <li>Everything in Focal Point for the first {s.trialDays} days.</li>
            <li>After that: {s.freeBreakdowns} smart breakdowns a week, the focus timer, Today&apos;s steps, Prepare tomorrow, and your 3 newest paintings in the Gallery.</li>
          </ul>
          <h2>Focal Point Plus</h2>
          <ul>
            <li>Unlimited smart breakdowns and &ldquo;I&apos;m stuck&rdquo;.</li>
            <li>Your whole Gallery, synced on every device.</li>
            <li><strong>{s.monthly} a month</strong> or <strong>{s.yearly} a year</strong>. Prices in USD; local taxes may be added at checkout.</li>
          </ul>
          <p>Plus renews automatically until you cancel. You can cancel at any time, and it stays active until the end of the period you paid for. See the <a href="/refunds">refund policy</a>.</p>
          <p>Payments are handled by Paddle.com, our reseller and Merchant of Record, who also handles billing questions and receipts.</p>
        </>
      }
      he={
        <>
          <p>Focal Point עוזרת לעשות דבר אחד בכל פעם: כותבים מה צריך לעשות, והיא מפרקת את זה לצעדים קטנים שאפשר להתחיל מיד.</p>
          <h2>חינם</h2>
          <ul>
            <li>הכול פתוח ב-{s.trialDays} הימים הראשונים.</li>
            <li>אחר כך: {s.freeBreakdowns} פירוקים חכמים בשבוע, טיימר המיקוד, הצעדים של היום, הכנה למחר, ו-3 הציורים האחרונים בגלריה.</li>
          </ul>
          <h2>Focal Point Plus</h2>
          <ul>
            <li>פירוקים חכמים ו&quot;נתקעתי&quot; ללא הגבלה.</li>
            <li>כל הגלריה, מסונכרנת בכל מכשיר.</li>
            <li><strong>{s.monthly} לחודש</strong> או <strong>{s.yearly} לשנה</strong>. המחירים בדולר; ייתכן שיתווספו מיסים מקומיים בתשלום.</li>
          </ul>
          <p>המנוי מתחדש אוטומטית עד שמבטלים. אפשר לבטל בכל רגע, והמנוי נשאר פעיל עד סוף התקופה ששולמה. ראו את <a href="/refunds">מדיניות ההחזרים</a>.</p>
          <p>התשלומים מטופלים על ידי Paddle.com, המשווק והגורם המוכר (Merchant of Record), שמטפל גם בשאלות חיוב ובקבלות.</p>
        </>
      }
    />
  );
}
