# Focal Point

One thing at a time. The user dumps everything they need to do; Claude breaks it into ~5-minute actions; the app shows only the one in front of them.

## Run locally

```bash
npm install
cp .env.example .env.local     # then paste your key into ANTHROPIC_API_KEY
npm run dev                    # http://localhost:3000
```

Get a key at https://console.anthropic.com → API Keys.

## How the Claude part works

- `app/api/decompose/route.ts` is a server route. The API key stays on the server and never reaches the browser.
- `mode: "plan"` turns the brain dump into ordered actions (3–7 min each, no patronizing micro-steps, gentle first step for intimidating tasks, same language as the user).
- `mode: "stuck"` ("נתקעתי") splits the current action into 2–4 smaller steps.
- Claude answers through a forced tool call (`return_actions`), so the output is always clean JSON.
- Model: `claude-sonnet-5-5` by default. Override with `ANTHROPIC_MODEL` in `.env.local`.
- If Claude is unreachable, planning falls back silently to a simple local split, so the user is never blocked. In dev mode a small notice tells you the key is missing.

## Storage

Progress (current sequence, tomorrow's plan, artwork tiles, collection) is saved locally and synced to a private Vercel Blob store through `app/api/state/route.ts`.
Each device gets an anonymous 12-character sync code (Menu → הגדרות → סנכרון). Entering the same code on another device loads the same progress. The code is the key, so it should be kept private.
Needs `BLOB_READ_WRITE_TOKEN` (added automatically when the Blob store is connected to the Vercel project).

## Structure

```
app/api/decompose/route.ts   Claude API call
components/FocalPointApp.tsx state machine + screens
components/Screen.tsx        the display: status bar, current action, progress bar
components/Wheel.tsx         the click wheel: MENU, ⏮ restart, ⏭ later, ▶❙❙ start/pause, center = primary action
components/Overlays.tsx      artwork reveal + Collection
components/Intro.tsx         short launch moment
lib/state.ts                 reducer, sequences (4–6 actions), tile reveal, localStorage
lib/artwork.ts               generative artworks (geometry / perspective / focal point)
```

All progress is stored in localStorage (`focal-point:v1`).

## Deploy to Vercel

Import the folder, then add `ANTHROPIC_API_KEY` under Project → Settings → Environment Variables.
