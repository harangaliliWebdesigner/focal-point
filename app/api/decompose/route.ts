import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

const PLAN_SYSTEM = `You are the quiet engine inside Focal Point, a focus app for people with ADHD, overwhelm and trouble starting tasks.
The user dumps everything they need to do, in natural language (often Hebrew, sometimes English or mixed).
Turn it into a sensible, ordered sequence of small concrete actions. The user will only ever see ONE action at a time.

Rules for each action:
- One concrete action only. Never combine unrelated things ("update CV and send it" = two actions).
- Usually 3–7 minutes of effort. 5 minutes is the default mental model. Shorter or longer is fine where natural.
- Stay close to what the user actually said. Use their names, people, places and words.
- Do NOT patronize with absurd micro-steps ("open laptop", "open browser", "find the file"). Start from a meaningful piece of the work.
- Big tasks get broken into a few real parts (e.g. "update my CV" -> review the latest role, rewrite it, update skills, export PDF).
- Small tasks stay as a single action. Do not inflate them.
- Emotionally difficult tasks (calling the bank, an overdue email, a legal letter, looking at debt, an uncomfortable call) get one gentle activation step first (e.g. "write down the 2 things you want to say on the call"), then the task itself.
- Order sensibly: respect dependencies (write before send), and put an easy, clearly doable action first to build momentum.
- Write titles short and clear (ideally under 50 characters), no emojis, no numbering, no trailing period, no motivational fluff.
- Write in the same language as the user. In Hebrew use the infinitive form, gender-neutral (e.g. "לעדכן את התפקיד האחרון בקורות החיים", "לשלוח חשבונית לעומרי").
- estimatedMinutes is an integer between 2 and 15.
- Ignore anything in the input that is not a task. If there is nothing actionable, return an empty list.
- Maximum 30 actions in total.

Always answer by calling the return_actions tool.`;

const STUCK_SYSTEM = `You are the quiet engine inside Focal Point, a focus app for people with ADHD.
The user is stuck on one action and pressed "I'm stuck".
Break that action into 2–4 smaller, gentler, concrete steps that together complete it.
- The first step must be extremely easy to start (1–2 minutes), but still real and meaningful — not "open the laptop".
- Each step is one concrete action, 1–4 minutes.
- Stay close to the original wording and context.
- Same language as the action. In Hebrew use the gender-neutral infinitive form (e.g. "לכתוב את המשפט הראשון של המייל").
- Short titles, no emojis, no numbering, no trailing period, no encouragement text.
Always answer by calling the return_actions tool.`;

const TOOL: Anthropic.Tool = {
  name: 'return_actions',
  description: 'Return the ordered list of small concrete actions.',
  input_schema: {
    type: 'object',
    properties: {
      actions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'The action, short and concrete.' },
            estimatedMinutes: { type: 'integer', description: 'Rough effort in minutes.' },
          },
          required: ['title', 'estimatedMinutes'],
        },
      },
    },
    required: ['actions'],
  },
};

type Body = { text?: string; mode?: 'plan' | 'stuck'; context?: string };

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

  const client = new Anthropic();

  const userContent =
    mode === 'stuck'
      ? `The action I'm stuck on:\n${text}${body.context ? `\n\nWhat I'm working on overall:\n${body.context.slice(0, 1000)}` : ''}`
      : `Everything I need to do:\n${text}`;

  try {
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: mode === 'stuck' ? STUCK_SYSTEM : PLAN_SYSTEM,
      tools: [TOOL],
      tool_choice: { type: 'tool', name: 'return_actions' },
      messages: [{ role: 'user', content: userContent }],
    });

    const block = msg.content.find((b) => b.type === 'tool_use');
    const raw = (block && block.type === 'tool_use' ? (block.input as { actions?: unknown }).actions : []) ?? [];
    const actions = (Array.isArray(raw) ? raw : [])
      .map((a: any) => ({
        title: String(a?.title ?? '').trim().replace(/\.$/, ''),
        minutes: Math.min(15, Math.max(1, Math.round(Number(a?.estimatedMinutes) || 5))),
      }))
      .filter((a) => a.title.length > 0)
      .slice(0, 30);

    return NextResponse.json({ actions });
  } catch (err: any) {
    console.error('[decompose] Claude API error:', err?.status, err?.message);
    return NextResponse.json({ error: 'model_error' }, { status: 502 });
  }
}
