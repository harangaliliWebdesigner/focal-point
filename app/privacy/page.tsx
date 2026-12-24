import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { SITE } from '@/lib/legal/site';

export const metadata: Metadata = { title: 'Privacy policy · Focal Point' };

export default function Page() {
  const s = SITE;
  return (
    <LegalPage
      title="Privacy policy"
      titleHe="מדיניות פרטיות"
      en={
        <>
          <p>Focal Point is run by {s.owner}, {s.country} (&ldquo;we&rdquo;). This page explains what we keep and why. We keep as little as we can.</p>
          <h2>What we keep</h2>
          <ul>
            <li><strong>Your steps and progress:</strong> the tasks you write, your sequences, your settings and your Gallery. They&apos;re saved on your device and, so you don&apos;t lose them, in our storage (Vercel Blob). Without an account they&apos;re linked to a random code on your device, not to you.</li>
            <li><strong>Your email</strong>, if you create an account to save progress across devices. Sign-in is handled by Supabase.</li>
            <li><strong>Payment details</strong>, if you buy Plus. Paddle handles the payment and keeps your card details; we only receive your subscription status and a customer id.</li>
          </ul>
          <h2>Smart breakdowns</h2>
          <p>When you ask Focal Point to break tasks down, the text you wrote is sent to Anthropic&apos;s Claude API to create the steps. Anthropic doesn&apos;t use it to train its models. Don&apos;t include anything you&apos;d rather keep to yourself.</p>
          <h2>What we don&apos;t do</h2>
          <p>No ads, no selling or sharing your data for marketing, no third-party tracking. Fonts are loaded from Google Fonts and Fontshare, which see your IP address like any website does.</p>
          <h2>Who processes data for us</h2>
          <p>Vercel (hosting and storage), Supabase (accounts), Anthropic (breakdowns), Paddle (payments). Some of them store data outside your country, under their own safeguards.</p>
          <h2>Your choices</h2>
          <p>You can ask us to see, correct, export or delete your data at any time: write to <a href={`mailto:${s.contact}`}>{s.contact}</a>. Deleting your account removes your saved progress from our storage.</p>
          <h2>Contact</h2>
          <p>{s.owner} · <a href={`mailto:${s.contact}`}>{s.contact}</a></p>
        </>
      }
      he={
        <>
          <p>Focal Point מופעלת על ידי {s.ownerHe}, ישראל (&quot;אנחנו&quot;). כאן מוסבר מה נשמר ולמה. אנחנו שומרים כמה שפחות.</p>
          <h2>מה נשמר</h2>
          <ul>
            <li><strong>הצעדים וההתקדמות:</strong> המשימות שכתבתם, הרצפים, ההגדרות והגלריה. הם נשמרים במכשיר, וכדי שלא ילכו לאיבוד גם באחסון שלנו (Vercel Blob). בלי חשבון הם מקושרים לקוד אקראי במכשיר, לא אליכם.</li>
            <li><strong>כתובת המייל</strong>, אם פותחים חשבון כדי לשמור התקדמות בין מכשירים. הכניסה מנוהלת על ידי Supabase.</li>
            <li><strong>פרטי תשלום</strong>, אם קונים Plus. Paddle מטפלת בתשלום ושומרת את פרטי הכרטיס; אנחנו מקבלים רק את מצב המנוי ומזהה לקוח.</li>
          </ul>
          <h2>פירוק חכם</h2>
          <p>כשמבקשים לפרק משימות, הטקסט שכתבתם נשלח ל-Claude API של Anthropic כדי ליצור את הצעדים. Anthropic לא משתמשת בו לאימון המודלים שלה. כדאי לא לכתוב שם מה שתעדיפו לשמור לעצמכם.</p>
          <h2>מה אנחנו לא עושים</h2>
          <p>אין פרסומות, לא מוכרים ולא משתפים מידע לשיווק, ואין מעקב של צד שלישי. הגופנים נטענים מ-Google Fonts ומ-Fontshare, שרואים את כתובת ה-IP כמו בכל אתר.</p>
          <h2>מי מעבד מידע בשבילנו</h2>
          <p>Vercel (אחסון ושרתים), Supabase (חשבונות), Anthropic (פירוק משימות), Paddle (תשלומים). חלקם שומרים מידע מחוץ לישראל, לפי אמצעי ההגנה שלהם.</p>
          <h2>הזכויות שלכם</h2>
          <p>אפשר לבקש בכל עת לעיין במידע, לתקן, לייצא או למחוק אותו: כותבים ל-<a href={`mailto:${s.contact}`}>{s.contact}</a>. מחיקת החשבון מוחקת את ההתקדמות השמורה מהאחסון שלנו.</p>
          <h2>יצירת קשר</h2>
          <p>{s.ownerHe} · <a href={`mailto:${s.contact}`}>{s.contact}</a></p>
        </>
      }
    />
  );
}
