# Focal Point — Product Context & Development Guide

## 0. Purpose of this document

This file gives Claude the full product context for **Focal Point**, and the current state of the real app.

- **Live app:** https://www.focalpoint-app.com (also https://focal-point-alpha.vercel.app)
- **Code:** GitHub `harangaliliWebdesigner/focal-point` (Next.js). `main` is production.
- The old ChatGPT Sites prototype is retired. The code and this document are the source of truth.

Sections 1–9 and 13–23 describe the product and still hold. Sections 10–12, 16 and 24–36 describe how it is built **now** (December 2026). Section 44 is the working setup: deploy, branches, environment.

The goal is to evolve the existing product, not reinvent it.
Do not introduce features that were previously discussed but later removed (section 29).

---

# 1. Product summary

**Focal Point** is a focus and execution app designed primarily for people who struggle with:

- ADHD
- overwhelm
- task initiation
- switching between too many things
- long or intimidating task lists
- deciding what to do next
- staying with one task long enough to make progress

The central product idea is:

> **One thing at a time.**

The user should not have to manage an entire productivity system.

They should not need to constantly prioritize, reorganize, maintain categories, move cards, review dashboards, or scan long lists.

Focal Point takes a messy group of responsibilities and turns it into a simple sequence of small, concrete actions.

At any moment, the interface should answer one question:

> **What should I do right now?**

---

# 2. The problem Focal Point solves

Traditional productivity tools often assume that the user is already capable of:

- planning
- prioritizing
- estimating
- breaking tasks down
- choosing where to start
- maintaining lists
- returning to the system consistently

For many people with ADHD, the list itself becomes part of the problem.

A long task list may create:

- cognitive overload
- avoidance
- indecision
- anxiety
- context switching
- paralysis

Focal Point intentionally hides most of the system during execution.

The user does not need to manage the plan while doing the work.

The system gives them the next concrete action.

---

# 3. Core product principle

## ONE ACTION AT A TIME

During execution, the current action is dominant.

There may be many actions stored internally, but the interface should strongly avoid exposing them as a conventional checklist.

The user should feel:

> “I don't need to deal with everything. I only need to do this.”

This principle should override conventional productivity UI patterns.

If a feature makes the app feel more like a task manager and less like a guided execution engine, reconsider it.

---

# 4. Product personality

Focal Point should feel:

- calm
- focused
- intelligent
- minimal
- tactile
- slightly playful
- visually sophisticated
- contemporary
- designed by a strong senior product designer
- supportive without being childish
- structured without being rigid

Avoid making it feel like:

- Todoist
- Trello
- a project-management dashboard
- a generic SaaS app
- a generic AI startup
- a wellness/meditation app
- a dopamine-heavy mobile game
- a productivity-guru product

The visual identity should feel distinctive.

---

# 5. Current core user journey

The intended experience is:

1. Open Focal Point.
2. See a very short introductory moment.
3. Enter or speak everything that needs to get done.
4. Focal Point turns the input into a sensible sequence of small actions.
5. The user sees only the current action.
6. The user starts a short focus interval, usually 5 minutes.
7. The user completes the action or continues working.
8. Focal Point smoothly presents the next action.
9. After completing a short sequence of actions, the user receives an artwork-reveal reward.
10. Progress is saved.
11. The user continues with the next sequence.

---

# 6. Intro / launch screen

On entry, show a short, elegant intro.

The purpose is to explain the product almost instantly.

It should not be a multi-step onboarding flow.

Conceptually:

> **One thing at a time.**

> Dump what you need to do.  
> Focal Point turns it into small actions and keeps you focused on the one in front of you.

The intro should:

- appear immediately
- be visually strong but minimal
- remain visible for roughly 2–4 seconds
- transition elegantly into the main experience
- eventually be shorter or skipped for returning users

Do not force the user through an onboarding carousel every time.

---

# 7. Brain dump / capture

The user should be able to enter responsibilities in natural language.

Voice input is an important long-term interaction, but text input must also work.

Example:

> I need to update my CV, call the insurance company, clean the kitchen and send an invoice to Omri.

The app should convert that into a practical sequence of actions.

The experience should feel like:

**input → actions**

Do not expose implementation jargon.

Do not display concepts like:

- “AI decomposition”
- “basic decomposition”
- “פירוק בסיסי”
- “AI mode”

The user should not care how the decomposition happened.

---

# 8. Task decomposition rules

The current preferred action size is approximately **5 minutes**.

Earlier explorations considered extremely tiny one-minute actions. That direction was later refined.

The current rule is:

- actions should usually be small enough to start easily
- actions should usually represent approximately 3–7 minutes of effort
- 5 minutes is the default mental model
- tasks can be shorter or longer where natural
- stay close to what the user actually said
- do not patronize the user with absurdly granular steps

Example:

User says:

> Update my CV.

Bad decomposition:

- Open laptop
- Open browser
- Open Google Drive
- Search for CV
- Open the document

Better decomposition:

- Review the latest role in your CV
- Rewrite the latest role description
- Update the skills section
- Export the updated PDF

Each displayed action should represent **one concrete action**.

Do not combine unrelated actions.

Bad:

> Update your CV and send it to three companies.

Better:

> Update your CV.

Then:

> Send the updated CV to the first company.

---

# 9. Handling intimidating tasks

The broader product should understand that some tasks are emotionally difficult, not just technically large.

Examples:

- call the bank
- open a legal letter
- send an overdue email
- look at debt
- make an uncomfortable phone call

For threatening tasks, smaller activation steps may be useful.

The architecture should support an interaction such as:

> **I'm stuck**

This can break the current action into smaller concrete steps.

Do not let this become the main interface before the core flow is stable.

---

# 10. The central circle

The central circle is the defining visual and interaction element of Focal Point.

It is not merely a button.

It represents:

- the focal point
- the current action
- commitment to the present moment
- the active focus session

The user's attention should naturally move toward the center of the screen.

Depending on state, the circle can contain:

- the current action
- the countdown timer
- primary completion controls
- very minimal supporting information

Do not overcrowd it.

The circle should remain visually dominant on both mobile and desktop.

---

# 11. The planet (circle visual treatment)

The circle is a soft **planet that gives off light**, on a warm paper background (`--bg: #F4F0EA`) with a fine grain. The green circle of the first prototype is gone.

- **Body** (`.planet-body`): a radial gradient core → mid → glow that feathers into the paper. The dark core reaches ~56% of the radius so white text always sits on it.
- **Palettes** (`lib/palette.ts`, `[core, mid, glow]`), one per state, with slow colour transitions:
  - blue: capture and focus (default); also every full-screen layer
  - teal: thinking (breakdown running), settings, account
  - blue → rose: gradually in the last ~40% of a focus interval
  - terra: time's up
  - sage: "Done."
  - violet: Prepare tomorrow, Plus
  - amber: the morning's first point
- **Readability rule (WCAG AA):** all text on the planet is solid white and must stay ≥ 4.5:1 at every moment of the animation, in every palette. Verify by rendering frames with animations paused at several times, not by eye. Last measured worst point: ~5.6:1.

# 12. The planet's light (replaces the ripple animation)

The planet feels alive like a real star: uneven, slow, gentle but visible. Every layer runs on its own period so nothing visibly loops:

- `.planet-halo`: a faint corona that breathes.
- `.planet-swell`: deep-toned swells that push the dark core outward here and there (they only darken, so contrast only improves).
- `.planet-flare`: soft lobes of light around the rim (masked outside ~58% of the radius, clear of text), at ~60% strength.
- `.planet-shimmer`: a slow conic shimmer inside the core (dark tones only).
- `.planet-light`: a soft highlight that wanders.

`prefers-reduced-motion` switches the moving layers off. The expanding-ring ripple of the first prototype is not used.

---

# 13. Timer

Restore and preserve the countdown timer behavior.

Default focus duration:

## 5:00

The timer counts down:

5:00  
4:59  
4:58  
...

until:

0:00

The timer belongs to the active task.

As time approaches zero, the visual treatment should gradually shift.

Do not suddenly switch to red at the end.

Use progressive feedback:

normal  
→ subtle warning  
→ warmer / stronger near zero

The goal is awareness, not anxiety.

When the timer reaches zero:

- clearly communicate that the focus interval ended
- do not automatically mark the action as completed
- let the user decide whether the task is complete

---

# 14. Focus durations

Supported now: 3, 5, then every 5 minutes up to 90, set with the circular dial on the planet's rim or in Your pace (3, 5, 10 or a custom number).

The current main/default experience should strongly emphasize:

## 5 minutes

Do not clutter the main focus screen with duration controls.

If duration selection exists, keep it secondary.

---

# 15. Hard Focus concept

A broader product concept is a stronger commitment session.

Before starting an action, the user may choose a focus duration.

During that interval, the app should behave as much as the platform allows like a commitment mode.

Possible behavior:

- keep the task dominant
- keep the screen awake where supported
- reduce navigation
- discourage accidental exits
- optionally use fullscreen
- reduce visual distractions

Important:

A normal web app cannot completely lock the user out of other phone apps.

Do not pretend that browser-level functionality can do this.

A future native version may integrate with operating-system focus / Screen Time / Do Not Disturb capabilities.

---

# 16. Navigation

A small header sits **above the planet**: the round menu button in one top corner and the **focal point** wordmark (with its small dot) in the other. In Hebrew the layout mirrors.

The menu opens inside the planet. Items, in order (some only when relevant): Back to focus, Today's steps, Add tasks, Prepare tomorrow, Gallery, Your pace (settings), Account / Save progress (when accounts are on) or Plus (when billing is on), Install the app (until installed), language switch (עברית / English).

Avoid large persistent navigation bars.

---

# 17. Sequence model

Tasks should be grouped into short sequences.

A sequence may contain approximately:

**4–6 actions**

Example:

1. Review your current CV
2. Rewrite the latest role
3. Update skills
4. Export PDF
5. Send CV

During execution, the user sees only the current action.

A very subtle progress cue is acceptable, such as:

> 2 / 5

or a graphical equivalent.

This provides orientation without turning the product into a checklist.

---

# 18. Task transitions

Moving between actions should feel smooth.

Avoid full page refreshes.

A useful mental model:

> **The Focal Point stays in place while tasks move through it.**

For example:

- current action fades or slides away
- next action appears
- circle remains stable

Motion should reinforce continuity.

---

# 19. Completing an action

Completion should feel satisfying but lightweight.

After the user completes an action:

1. acknowledge success
2. update sequence progress
3. transition to the next action

Do not introduce:

- coins
- XP
- points
- streak pressure
- virtual currencies

These systems were discussed previously and intentionally removed.

---

# 20. Artwork reveal — primary reward system

The main gamification system is the gradual reveal of artwork.

The user gradually uncovers a hidden artwork by completing work.

The image can conceptually be divided into tiles / squares / fragments.

Important:

## Do NOT reveal one tile after every task.

That approach was intentionally changed.

Instead:

- user completes a short sequence
- sequence completion triggers a meaningful reward moment
- several new parts of the artwork are revealed together

For example:

- 4 tiles
- 6 tiles
- one noticeable region of the artwork

This should feel more satisfying than a tiny reward after every click.

Possible animation:

- fade
- flip
- slide
- mask reveal
- assembly

Keep the reveal elegant.

Avoid casino-like reward design.

---

# 21. Artwork progression

The artwork represents accumulated focus.

Progression:

mostly hidden  
→ partially visible  
→ recognizable  
→ completed

When an artwork is completed, it moves into:

## Gallery

“Gallery” (גלריה) is the current label. It was called “Collection” before.

The user can then begin revealing a new artwork.

The emotional loop is:

> **I focused → I completed sequences → I revealed something beautiful.**

This is the main reward loop.

---

# 22. Gallery

The Gallery is the archive of completed artworks.

It should feel like something worth returning to.

Do not make it feel like a statistics dashboard.

The Gallery represents real accumulated effort in a visual, emotionally satisfying form.

---

# 23. Prepare Tomorrow

A major planned flow is:

## Prepare Tomorrow

During the evening, the app can invite the user to prepare the next day.

The user brain-dumps tomorrow's responsibilities.

Focal Point converts them into a sequence and saves it.

The next morning, the app does not ask the user to plan again.

Instead, it can immediately present the first action.

Desired feeling:

> “Yesterday's me already decided what to do. I just need to start.”

Possible morning copy:

> **Your first point is ready.**

Do not expose a huge morning task list.

Start with the first action.

---

# 24. Mobile-first design

Focal Point is primarily a mobile experience. Reference viewport: **390 × 844**.

The planet is **520 px** wide on that phone, deliberately wider than the screen, so its soft edges run off the sides (`--D: min(520px, 133.4vw)` on `main`; the `responsive-planet` branch lets larger phones grow a little).

Every input and textarea is at least **16 px**, so iOS Safari does not zoom into fields. Never go below 16 px on fields.

---

# 25. Desktop behavior

Do not turn the desktop version into a dashboard. The planet stays the main focus, centred, with generous whitespace.

Desktop size is fixed at 560 px on `main`. On the `responsive-planet` branch (not merged yet), it scales with the window: `clamp(560px, min(76dvh, 60vw), 1000px)`, and the content inside scales with it through `--pk`, set in `Planet.tsx`.

---

# 26. Visual identity

The Focal Point visual system can subtly reference:

- focal points
- geometry
- coordinates
- perspective
- spatial diagrams
- grids
- mathematical sketches
- technical drawing lines
- points and lines

These references should remain understated.

They should create identity, not visual noise.

Avoid generic productivity illustration styles.

---

# 27. Typography

Typography must prioritize clarity.

The current task is one of the most important pieces of text in the product.

Use:

- strong hierarchy
- excellent readability
- short line lengths
- generous breathing room
- clear contrast
- minimal secondary labeling

Avoid tiny interface labels everywhere.

The current action should visually dominate.

---

# 28. Tone of voice

The product voice is concise, calm and respectful.

Avoid productivity-guru language.

Bad:

> Crush your goals!

Bad:

> Become your most productive self!

Bad:

> Amazing! You earned 25 XP!

Better:

> One thing at a time.

> Start here.

> 5 minutes.

> Done.

> Next point.

> Your first point is ready.

The app should never talk down to the user.

---

# 29. Things that were explored and intentionally removed

Do not reintroduce these unless explicitly requested.

## No traffic-light urgency system

Do not classify tasks using:

- red
- yellow
- green

This concept was explored and removed.

## No coins

## No XP

## No virtual currency

## No points economy

## No reward after every tiny task

## No large execution checklist

## No conventional productivity dashboard

## No visible AI/basic decomposition modes

## No term “פירוק בסיסי”

## No excessive one-minute decomposition

## No Headspace-like design direction

## No helper sentence above the planet

## No green circle, no expanding-ring ripple (replaced by the planet and its light)

---

# 30. What exists today (December 2026)

Everything in the definition of done (section 41) works on the live site, plus:

- **Load animation:** a small dot at the exact centre with the **focal point** wordmark beside it. The name is wiped away by a mask, then the dot grows softly into the planet. Nothing else (header, captions, buttons) appears until the planet is full size.
- **Intro** for first visits only, inside the planet.
- **Breakdown by Claude** (`/api/decompose`), with a local fallback split if the API is unavailable. The user never sees which one ran.
- **I'm stuck:** breaks the current step into 2–4 smaller ones.
- **Timer** with a white progress ring on the planet; the colour warms gradually (blue → rose → terra at zero). It never auto-completes.
- **Circular duration dial:** before starting, drag around the planet's rim (`lib/dial.ts`: 3, 5, then 5-minute steps to 90; 30° per step). Haptic tick, a large live readout, keyboard arrows. An occasional hint (a finger tracing the top of the rim plus a light grey line, he/en) is on the `dial-hint` branch, not merged yet.
- **Today's steps** (`components/StepsLayer.tsx`): finished steps dimmed, steps ahead can be reordered, reworded or removed. Max 7 shown. Opened from the progress dots, the menu, or a button inside the planet under "I'm stuck", and only before a focus interval starts. It is a secondary view, not a checklist.
- **Full-screen planet** (`fill` stage): for the reveal, the Gallery and Today's steps, the planet grows until its dark core covers the screen (`--fill-k`). Layers on it always use blue. Closing fades the layer, then shrinks the planet; texts return only once it is back at normal size.
- **Artwork reveal:** only at the END of a sequence, 3–8 connected tiles at once on a 6×6 grid (`growRegion`). Artworks are 20 famous **public-domain paintings** (`public/paintings/paintings.json`, picked at random without repeats by `lib/paintings.ts`), shown on a paper sheet with square white cover tiles and the small focal point mark. Only add art that is public domain or yours.
- **Gallery** (formerly "Collection", גלריה): the painting in progress, finished paintings with title, artist and year, and the total finished streaks (`streaksDone`, never reset).
- **Prepare tomorrow** → in the morning, "Your first point is ready." in amber.
- **Hebrew and English:** Hebrew is the default (right-to-left, no flash of English on load). The choice is saved per device. Voice input listens in the selected language.
- **Install as an app:** manifest, icons (`public/icons`, the blue planet on cream), service worker (`public/sw.js`, `/api` never cached). The menu's "Install the app" opens one-tap install where the browser offers it (Android/desktop Chrome), and iPhone steps otherwise. iPhone Safari cannot be triggered programmatically.
- **Accounts (optional):** Supabase magic link or Google (`lib/auth.ts`). Signed in, progress syncs as `users/u_<id>.json`; signed out, as an anonymous device code.
- **Focal Point Plus (draft, off):** 14-day trial, then 3 AI breakdowns a week on the free plan. Paddle checkout behind flags. The free plan shows the 3 newest finished artworks. Price ids, client token and the Supabase project are still placeholders.

---

# 31. Technical stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**, plain CSS in `app/globals.css` (no Tailwind).
- **Claude API** via `@anthropic-ai/sdk`, server-side only (`app/api/decompose/route.ts`). Model from `ANTHROPIC_MODEL`, default `claude-sonnet-5-5`.
- **Vercel** hosting. **Vercel Blob** (private) stores progress and plan bookkeeping.
- **Supabase** (optional accounts), **Paddle** (draft billing).

Keep it simple. Do not overengineer.

---

# 32. Code map

```text
app/
  layout.tsx            fonts, language bootstrap (no flash), metadata, manifest/icons
  page.tsx              renders FocalPointApp
  globals.css           all styling: tokens, planet, layers, RTL
  manifest.ts           install manifest
  api/decompose         Claude breakdown + "I'm stuck"
  api/state             saved progress (Blob)
  api/billing/*         Plus status + Paddle webhook
components/
  FocalPointApp.tsx     state machine, screens, menu, layers
  Planet.tsx            the planet: light layers, timer ring, duration dial, fill stage
  StepsLayer.tsx        Today's steps
  ArtworkView.tsx       painting + tile cover
  InstallLayer.tsx      install instructions / prompt
  Icons.tsx
lib/
  state.ts              reducer, sequences (4–6 actions), reveal logic, persistence
  types.ts              Action, Sequence, Artwork, AppData (GRID = 6)
  i18n.ts               every string in en + he
  palette.ts            planet palettes, timer colour blend
  dial.ts               duration steps
  paintings.ts / artwork.ts
  decompose.ts          client for the API + local fallback
  sync.ts / auth.ts / billing.ts
  server/identity.ts, server/entitlements.ts
public/ icons/, paintings/, sw.js
scripts/fetch-paintings.mjs   downloads the paintings from Wikimedia Commons
```

---

# 33. Application states

Conceptually unchanged:

```text
INTRO → CAPTURE → READY → FOCUSING → ACTION_COMPLETE → NEXT_ACTION
      → SEQUENCE_COMPLETE → ARTWORK_REVEAL → NEXT_SEQUENCE / MAIN
```

Timer: `idle → running ⇄ paused → finished`. Load animation (`boot`: dot → wipe → grow → done) is separate from business state.

---

# 34. Persistence

- **Local first:** `localStorage` key `focal-point:v1` (sequence, artwork, gallery, prefs, intro seen, tomorrow). Language: `focal-point:lang`.
- **Cloud copy:** quietly synced to Vercel Blob through `/api/state`, per account when signed in, otherwise per device code. No screens for it.

---

# 35. AI / LLM

The breakdown understands tasks by meaning, not punctuation, keeps names and deadlines, puts an easy step first, and answers in the user's language (rules in the system prompt in `route.ts`, from section 8). The AI stays invisible in the product.

---

# 36. Typography and fonts

- **Wordmark** ("focal point", lowercase): **Satoshi Variable** from Fontshare (`.logotype`).
- **English UI:** Montserrat. **Hebrew UI:** Heebo (Montserrat has no Hebrew).
- Text inside the planet is white; text on the paper uses `--ink #1F2230` and `--muted #5C5E66` (≥ 5.7:1).

---

# 37. Motion principles

Motion matters in Focal Point.

Use motion for:

- app entry
- circle breathing
- timer feedback
- task transitions
- completion
- artwork reveals

Motion should generally be:

- smooth
- restrained
- purposeful
- soft
- calm

Avoid:

- bouncing everything
- aggressive spring animations
- constant motion
- attention-seeking effects
- dopamine-maximizing game behavior

---

# 38. What the product should make the user feel

Before opening the app:

> “I have too much to do.”

After opening the app:

> “Okay. I only need to do this.”

During focus:

> “I can do five minutes.”

After completing a sequence:

> “I actually moved forward.”

Over time:

> “I have created visible evidence of all the times I managed to focus.”

That emotional transformation is more important than the number of features.

---

# 39. Long-term direction

Potential future areas include:

- native mobile app
- App Store / Google Play
- user accounts
- membership / subscription
- Stripe or platform billing
- stronger LLM decomposition
- voice-first input
- native OS focus integrations
- multiple artwork collections
- personalized focus durations
- intelligent evening planning
- morning handoff
- usage insights
- English and Hebrew support

These are future directions.

Do not let them distract from the core MVP.

---

# 40. Product decision rule

When deciding whether to add a feature, ask:

> **Does this make it easier for the user to know exactly what to do next?**

If yes, it may belong.

If it mainly adds:

- management
- configuration
- dashboards
- choices
- metrics
- categories
- complexity

then it probably does not belong in the core experience.

---

# 41. Definition of done for the core experience

A successful current version should allow the user to:

- open the app
- quickly understand the idea
- enter responsibilities
- receive sensible small actions
- see only one action at a time
- focus on it inside the central circle
- run a 5-minute countdown
- see gentle visual urgency near zero
- mark an action complete
- transition smoothly to the next action
- understand sequence progress without seeing a large list
- complete a short sequence
- receive a satisfying multi-tile artwork reveal
- retain progress after leaving

The following should never appear in this version:

- coins
- XP
- traffic-light urgency
- large to-do dashboards
- “basic decomposition”
- visible AI-mode switching

---

# 42. Instructions to Claude when working on the project

Whenever you work on Focal Point:

1. Read this file first.
2. Look at the live app (www.focalpoint-app.com) or render it locally before changing visuals.
3. Preserve the central-circle experience.
4. Do not introduce conventional productivity patterns automatically.
5. Prefer removing cognitive load over adding features.
6. Keep execution focused on one action.
7. Keep the app visually refined and calm.
8. Treat artwork reveal as the primary reward system.
9. Do not reintroduce discarded concepts.
10. When unsure, choose the solution that makes the next action clearer.

The guiding sentence for the entire product is:

# ONE THING AT A TIME.

---

# 43. Decisions made with the user (keep them)

- No helper sentence (caption) above the planet on any screen.
- The reveal happens only at the end of a sequence, never per task.
- Paintings on a paper sheet, square white cover tiles with thin lines and the small logo mark.
- Texts and menus reappear only after the planet is back at its normal size.
- Planet light: uneven and star-like, gentle but visible; text contrast always AA.
- Hebrew is the default language; everything exists in both languages.
- Build work happens in the Developer thread; the Project Manager thread is for planning only.

---

# 44. Working setup

- **Deploy:** Vercel project `focal-point` (team `harangalilidesign-5936s-projects`). Every push to `main` goes live on www.focalpoint-app.com, so only merge to `main` when the user wants it live. Every other branch gets its own preview link.
- **Open branches (not yet on `main`):** `dial-hint` (duration hint), `responsive-planet` (desktop size scales with the window). Old branches: `english-gradient`, `feature/launch-update` (both already in `main`).
- **Run locally:** `npm install`, `cp .env.example .env.local`, add `ANTHROPIC_API_KEY`, `npm run dev`. The user's Mac copy is `~/Sites/focal-point/focal-point-en` (run `git pull` there after changes).
- **Environment** (see `.env.example`): `ANTHROPIC_API_KEY` (set for Production on Vercel; previews fall back to the local split unless it is also enabled for Preview), `ANTHROPIC_MODEL`, `BLOB_READ_WRITE_TOKEN`, optional Supabase and Paddle variables, `BILLING_ENABLED` / `NEXT_PUBLIC_BILLING_ENABLED` (off).
- **Before shipping visual changes:** build, render the affected screens in he and en at 390×844 and desktop, and re-measure planet text contrast when anything behind text changes.
