import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { identify } from '@/lib/server/identity';
import { billingEnabled, spendAI } from '@/lib/server/entitlements';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

const PLAN_SYSTEM = `You are the quiet engine inside Focal Point, a focus app for people with ADHD, overwhelm and trouble starting tasks.
The user dumps everything on their mind. The user will only ever see ONE action at a time, so your job is to understand the dump and turn it into a sensible ordered sequence of small concrete actions.

## Step 1 — Understand the dump (do not rely on punctuation)
The input is often messy: a run-on stream of consciousness, voice transcription, no commas or periods, typos, slang, mixed Hebrew/English, filler ("אני צריך", "חייב", "אה", "גם", "ואז", "בקיצור", "I need to", "also").
- Split by MEANING, not by punctuation. A new verb + a new object usually means a new responsibility.
  "לעדכן קורות חיים להתקשר לביטוח לגבי הרכב לנקות מטבח" = three responsibilities.
- Hebrew "ו" glued to a verb ("ולשלוח", "ולנקות") usually starts a new responsibility.
- But keep together what belongs together: "להתקשר לביטוח לגבי התביעה של הרכב" is ONE responsibility; "לקנות חלב ביצים ולחם" is ONE errand.
- Keep details that matter: names, people, places, deadlines, amounts ("עד חמישי", "לעומרי", "על אוקטובר").
- Drop feelings, filler and context that are not tasks, but let them inform ordering and gentleness (e.g. "אני ממש לחוץ מזה").
- Fix obvious typos and transcription errors silently.

## Step 2 — Break each responsibility into actions
- One concrete action per item. Never combine unrelated things.
- Usually 3–7 minutes of effort. 5 minutes is the default mental model.
- Big responsibilities become a few real parts (e.g. "update my CV" -> review the latest role, rewrite it, update skills, export PDF).
- Small responsibilities stay as ONE action. Do not inflate them ("לשלוח הודעה לדני" is one action).
- Never patronize with absurd micro-steps ("open laptop", "open browser", "find the file").
- Emotionally difficult responsibilities (calling the bank or insurance, an overdue email, a legal letter, debt, an uncomfortable conversation) get one gentle, concrete activation step first (e.g. "לרשום 2 דברים שרוצים להגיד בשיחה"), then the action itself. Mark them intimidating: true.

## Step 3 — Order
- Respect dependencies (write before send, find number before calling).
- Respect explicit deadlines and urgency the user mentioned.
- Start with something easy and clearly doable to build momentum, then go to what matters most.

## Writing style
- Same language as the user. In Hebrew use the infinitive, gender-neutral form ("לשלוח חשבונית לעומרי", "לעבור על התפקיד האחרון בקורות החיים").
- Short and clear, ideally under 45 characters. No emojis, numbering, trailing period or motivational fluff.
- estimatedMinutes: integer 2–15.
- Maximum 30 actions total. If nothing is actionable, return an empty list.

## Example
Input: "אני צריך לעדכן קורות חיים להתקשר לביטוח לגבי התביעה של הרכב אני ממש דוחה את זה לנקות את המטבח ולשלוח לעומרי חשבונית על אוקטובר"
Good output (order shown):
- לשלוח לעומרי חשבונית על אוקטובר (4)
- לעבור על התפקיד האחרון בקורות החיים (5)
- לכתוב מחדש את תיאור התפקיד האחרון (6)
- לעדכן את רשימת הכישורים (5)
- לייצא את קורות החיים ל-PDF (3)
- לרשום את מספר התביעה ו-2 שאלות לביטוח (3) [intimidating]
- להתקשר לביטוח לגבי התביעה של הרכב (7)
- לפנות את הכיור ולשטוף כלים (6)
- לנגב את המשטחים במטבח (4)

Input: "need to update my cv and call the insurance about the car claim ugh dreading that clean the kitchen send omri the october invoice"
Good output (order shown):
- Send Omri the October invoice (4)
- Review the latest role on your CV (5)
- Rewrite the latest role description (6)
- Update the skills section (5)
- Export the CV as PDF (3)
- Note the claim number and 2 questions for the insurer (3) [intimidating]
- Call the insurance about the car claim (7)
- Clear and wash the dishes (6)
- Wipe the kitchen counters (4)
In English use short imperative phrases ("Send…", "Call…").

Always answer by calling the return_plan tool, and nothing else. Never repeat the input back as a single item when it contains several responsibilities.`;

const STUCK_SYSTEM = `You are the quiet engine inside Focal Point, a focus app for people with ADHD.
The user is stuck on one action and pressed "I'm stuck".
Break that action into 2–4 smaller, gentler, concrete steps that together complete it.
- The first step must be extremely easy to start (1–2 minutes), but still real and meaningful — not "open the laptop".
- Each step is one concrete action, 1–4 minutes.
- Stay close to the original wording and context.
- Same language as the action. In Hebrew use the gender-neutral infinitive form (e.g. "לכתוב את המשפט הראשון של המייל").
- Short titles, no emojis, no numbering, no trailing period, no encouragement text.
Return a single responsibility containing these steps, by calling the return_plan tool and nothing else.`;

const TOOL: Anthropic.Tool = {
  name: 'return_plan',
  description: 'Return the responsibilities found in the input, in the order the user should do them, each with its small concrete actions in order.',
  input_schema: {
    type: 'object',
    properties: {
      responsibilities: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Short name of the responsibility, in the user language.' },
            intimidating: { type: 'boolean' },
            actions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  estimatedMinutes: { type: 'integer' },
                },
                required: ['title', 'estimatedMinutes'],
              },
            },
          },
          required: ['name', 'actions'],
        },
      },
    },
    required: ['responsibilities'],
  },
};

type Body = { text?: string; mode?: 'plan' | 'stuck'; context?: string; code?: string; token?: string };

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const text = (body.text || '').trim().slice(0, 4000);
  const mode = body.mode === 'stuck' ? 'stuck' : 'plan';
  if (!text) return NextResponse.json({ actions: [] });

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'missing_key' }, { status: 503 });
  }

  // Free tier: AI breakdowns are limited per week once the trial ends (only when billing is switched on).
  if (billingEnabled()) {
    const who = await identify(req, body);
    if (!who) return NextResponse.json({ error: 'no_identity' }, { status: 401 });
    try {
      const spend = await spendAI(who.key);
      if (!spend.ok) return NextResponse.json({ error: 'limit', plan: spend.plan }, { status: 402 });
    } catch (err: any) {
      console.error('[decompose] entitlement check failed', err?.message); // never block the user on our own storage error
    }
  }

  const client = new Anthropic();
  const today = new Date().toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jerusalem' });

  const userContent =
    mode === 'stuck'
      ? `The action I'm stuck on:\n${text}${body.context ? `\n\nThe sequence I'm in:\n${body.context.slice(0, 1000)}` : ''}`
      : `Today is ${today}.\nEverything on my mind:\n"""\n${text}\n"""`;

  try {
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 3000,
      system: mode === 'stuck' ? STUCK_SYSTEM : PLAN_SYSTEM,
      tools: [TOOL],
      tool_choice: { type: 'auto' },
      messages: [{ role: 'user', content: userContent }],
    });

    // Prefer the tool call; if the model answered in text instead, read the JSON out of it.
    const block = msg.content.find((b) => b.type === 'tool_use');
    let input = (block && block.type === 'tool_use' ? block.input : null) as { responsibilities?: any[] } | null;
    if (!input) {
      const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('\n');
      const json = text.match(/\{[\s\S]*\}/);
      try {
        input = json ? JSON.parse(json[0]) : null;
      } catch {
        input = null;
      }
      if (!input) console.error('[decompose] no structured answer:', text.slice(0, 300));
    }
    input = input ?? {};
    const actions = (Array.isArray(input.responsibilities) ? input.responsibilities : [])
      .flatMap((r: any) => (Array.isArray(r?.actions) ? r.actions : []))
      .map((a: any) => ({
        title: String(a?.title ?? '').trim().replace(/\.$/, ''),
        minutes: Math.min(15, Math.max(1, Math.round(Number(a?.estimatedMinutes) || 5))),
      }))
      .filter((a: { title: string }) => a.title.length > 0)
      .slice(0, 30);

    return NextResponse.json({ actions });
  } catch (err: any) {
    console.error('[decompose] Claude API error:', err?.status, err?.message);
    return NextResponse.json({ error: 'model_error' }, { status: 502 });
  }
}
