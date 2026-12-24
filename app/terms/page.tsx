import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { SITE } from '@/lib/legal/site';

export const metadata: Metadata = { title: 'Terms of use · Focal Point' };

export default function Page() {
  const s = SITE;
  return (
    <LegalPage
      title="Terms of use"
      titleHe="תנאי שימוש"
      en={
        <>
          <p>These terms are between you and {s.owner}, {s.country}, who runs Focal Point at {s.url}. By using Focal Point you agree to them.</p>
          <h2>The service</h2>
          <p>Focal Point helps you turn what you need to do into small steps and focus on one at a time. It&apos;s a focus aid, not medical, psychological or professional advice. Suggested steps are created automatically and may be imperfect: use your own judgement.</p>
          <h2>Your account and content</h2>
          <p>You can use Focal Point without an account. If you create one, keep access to your email safe. What you write stays yours; you give us permission to store and process it only to run the service, as described in the <a href="/privacy">privacy policy</a>.</p>
          <h2>Fair use</h2>
          <p>Don&apos;t misuse the service: no attempts to break, overload or reverse-engineer it, and no unlawful content. We may limit or stop access if this happens.</p>
          <h2>Focal Point Plus</h2>
          <p>Plus is a paid subscription, sold by our online reseller Paddle.com, who is the Merchant of Record for all orders and handles customer service for billing. Paddle&apos;s <a href="https://www.paddle.com/legal/checkout-buyer-terms">buyer terms</a> apply to your purchase. Prices and what&apos;s included are on the <a href="/pricing">pricing page</a>. Plus renews automatically until you cancel; refunds are described in the <a href="/refunds">refund policy</a>.</p>
          <h2>Changes and availability</h2>
          <p>We keep improving Focal Point and may change or remove features. We try to keep it available but can&apos;t promise it will always be uninterrupted. If we change these terms in a meaningful way, we&apos;ll update the date above and, for subscribers, tell you in advance.</p>
          <h2>Liability</h2>
          <p>Focal Point is provided &ldquo;as is&rdquo;. To the extent the law allows, we&apos;re not liable for indirect losses, and our total liability is limited to what you paid us in the last 12 months. Nothing here limits rights you have under consumer law.</p>
          <h2>Law</h2>
          <p>These terms are governed by the laws of the State of Israel, without limiting the mandatory consumer protections of the country you live in.</p>
          <h2>Contact</h2>
          <p><a href={`mailto:${s.contact}`}>{s.contact}</a></p>
        </>
      }
      he={
        <>
          <p>התנאים האלה הם בינך לבין {s.ownerHe}, ישראל, שמפעיל/ה את Focal Point בכתובת {s.url}. השימוש ב-Focal Point מהווה הסכמה להם.</p>
          <h2>השירות</h2>
          <p>Focal Point עוזרת להפוך את מה שצריך לעשות לצעדים קטנים ולהתמקד באחד בכל פעם. זה כלי עזר למיקוד, לא ייעוץ רפואי, פסיכולוגי או מקצועי. הצעדים נוצרים אוטומטית ועלולים להיות לא מדויקים, ולכן כדאי להפעיל שיקול דעת.</p>
          <h2>החשבון והתוכן שלכם</h2>
          <p>אפשר להשתמש ב-Focal Point גם בלי חשבון. מי שפותח חשבון אחראי לשמור על הגישה למייל שלו. מה שכותבים נשאר שלכם; אתם מרשים לנו לשמור ולעבד אותו רק כדי להפעיל את השירות, כמתואר ב<a href="/privacy">מדיניות הפרטיות</a>.</p>
          <h2>שימוש הוגן</h2>
          <p>אין לנצל את השירות לרעה: לא לנסות לפרוץ, להעמיס או לבצע הנדסה הפוכה, ולא להעלות תוכן בלתי חוקי. במקרה כזה אנחנו רשאים להגביל או להפסיק את הגישה.</p>
          <h2>Focal Point Plus</h2>
          <p>Plus הוא מנוי בתשלום, שנמכר על ידי המשווק המקוון Paddle.com, הגורם המוכר (Merchant of Record) בכל ההזמנות, שמטפל גם בשירות הלקוחות בנושאי חיוב. <a href="https://www.paddle.com/legal/checkout-buyer-terms">תנאי הקנייה של Paddle</a> חלים על הרכישה. המחירים ומה שכלול מופיעים ב<a href="/pricing">דף המחירים</a>. המנוי מתחדש אוטומטית עד הביטול; ההחזרים מתוארים ב<a href="/refunds">מדיניות ההחזרים</a>.</p>
          <h2>שינויים וזמינות</h2>
          <p>אנחנו ממשיכים לשפר את Focal Point ועשויים לשנות או להסיר יכולות. אנחנו משתדלים שהשירות יהיה זמין, אבל לא יכולים להבטיח שיפעל תמיד ללא הפרעה. אם נשנה את התנאים באופן מהותי, נעדכן את התאריך למעלה, ולמנויים נודיע מראש.</p>
          <h2>אחריות</h2>
          <p>Focal Point ניתנת &quot;כמות שהיא&quot;. במידה שהחוק מתיר, איננו אחראים לנזקים עקיפים, והאחריות הכוללת שלנו מוגבלת לסכום ששילמתם לנו ב-12 החודשים האחרונים. אין באמור כדי לגרוע מזכויות לפי חוק הגנת הצרכן.</p>
          <h2>דין</h2>
          <p>על התנאים חלים דיני מדינת ישראל, בלי לגרוע מהגנות צרכניות מחייבות במדינת המגורים שלכם.</p>
          <h2>יצירת קשר</h2>
          <p><a href={`mailto:${s.contact}`}>{s.contact}</a></p>
        </>
      }
    />
  );
}
