# Focal Point — Product Context & Development Guide

## 0. Purpose of this document

This file gives Claude the full product context for **Focal Point**.

Focal Point currently exists as a working prototype built in **ChatGPT Sites**.

Live prototype:

https://focal-point-haran.harangalilidesign.chatgpt.site

There is currently **no source-code export or repository available from Sites**.

Therefore:

- Treat the live site as the current visual/interaction reference.
- Treat this document as the product and behavior source of truth.
- If rebuilding locally, inspect the live site first and recreate the current experience faithfully before making major changes.
- Do not reinterpret the product as a generic productivity app.
- Do not introduce features that were previously discussed but later removed.

The goal is to evolve the existing product, not reinvent it.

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

# 11. Circle visual treatment

The current preferred circle is a soft translucent green.

The green should feel:

- milky
- slightly transparent
- calm
- tactile
- highly readable
- not neon
- not flat
- not overly glossy

Think soft translucent material rather than a bright solid button.

Readability is more important than transparency.

---

# 12. Ambient ripple animation

The circle should feel quietly alive.

Every few seconds, a subtle circular ripple expands outward.

Behavior:

1. A thin circular outline appears near the central circle.
2. It slowly expands.
3. Its opacity decreases.
4. It disappears.

More than one ring may occasionally appear in sequence.

The animation should feel:

- ambient
- slow
- elegant
- barely noticeable
- non-distracting

Avoid:

- sonar-like animation
- loading-spinner feeling
- alert behavior
- aggressive pulsing

The intended feeling is:

> the interface is breathing.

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

The product should eventually support:

- 3 minutes
- 5 minutes
- 10 minutes
- custom duration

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

The hamburger menu should sit:

## ABOVE THE CENTRAL CIRCLE

This was an intentional decision based on earlier versions.

The navigation should remain secondary to the current action.

Potential navigation:

- Focus
- Prepare Tomorrow
- Collection
- Settings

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

## Collection

“Collection” is currently the preferred label.

The user can then begin revealing a new artwork.

The emotional loop is:

> **I focused → I completed sequences → I revealed something beautiful.**

This is the main reward loop.

---

# 22. Collection

Collection is the archive of completed artworks.

It should feel like something worth returning to.

Do not make it feel like a statistics dashboard.

The Collection represents real accumulated effort in a visual, emotionally satisfying form.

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

Focal Point is primarily a mobile experience.

A key reference viewport is approximately:

**390 × 844**

Mobile should feel intentional, not like a compressed desktop web app.

The central circle should remain the primary composition.

---

# 25. Desktop behavior

Do not turn the desktop version into a dashboard.

The circle remains the main focus.

Additional space can support restrained contextual information.

Possible layout:

LEFT:
- subtle sequence progress

CENTER:
- central Focal Point circle

RIGHT:
- artwork progress

These areas must remain secondary.

Whitespace is intentional.

Do not fill every part of the screen.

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

---

# 30. Current launch / main-screen priorities

The current product should prioritize:

1. short intro screen
2. task capture / brain dump
3. sensible approximately-5-minute action breakdown
4. central-circle current-task experience
5. functional 5:00 countdown timer
6. progressive timer visual feedback
7. milky translucent green circle
8. hamburger menu above circle
9. subtle expanding-ring animation
10. completion flow
11. smooth next-action transition
12. sequence progress
13. artwork reveal after sequence completion
14. persistent progress

These are more important than advanced infrastructure.

---

# 31. Current technical situation

The current version exists inside **ChatGPT Sites**.

There is no available export of the source code.

Therefore, when creating a local version:

1. inspect the live prototype
2. recreate the current visual experience
3. implement the behavior described in this file
4. build a clean maintainable architecture
5. do not assume the exact implementation used by Sites

Suggested modern stack if building from scratch locally:

- React
- TypeScript
- Next.js or another appropriate React framework
- Tailwind CSS or clean modern CSS
- lightweight animation tools where useful

The architecture should stay simple.

Do not overengineer the MVP.

---

# 32. Suggested domain model

This is conceptual, not mandatory.

```ts
type Action = {
  id: string
  title: string
  estimatedMinutes: number
  completed: boolean
}

type Sequence = {
  id: string
  title?: string
  actions: Action[]
  currentActionIndex: number
  completed: boolean
}

type Artwork = {
  id: string
  image: string
  tileCount: number
  revealedTiles: number[]
  completed: boolean
}
```

Adapt to the real architecture.

---

# 33. Suggested application states

Conceptually:

```text
INTRO
↓
CAPTURE
↓
READY
↓
FOCUSING
↓
ACTION_COMPLETE
↓
NEXT_ACTION
↓
SEQUENCE_COMPLETE
↓
ARTWORK_REVEAL
↓
NEXT_SEQUENCE / MAIN
```

Timer states:

```text
idle
running
paused
finished
```

Avoid tightly coupling animation state to business state.

---

# 34. Persistence

For the prototype/local MVP, persist useful progress.

Potentially store:

- current sequence
- current action
- completed actions
- current artwork
- revealed artwork tiles
- intro seen state
- user preferences
- timer/session data where appropriate

Local storage is acceptable for an early local version.

Do not introduce a complex backend before it is necessary.

---

# 35. AI / LLM direction

The long-term vision includes intelligent task decomposition.

The user can speak naturally and the system understands:

- individual responsibilities
- dependencies
- sensible ordering
- task size
- intimidating tasks
- what should be broken down further

However, the visible product should never become “an AI interface”.

The user should experience:

> “I said what I need to do, and now I know what to do next.”

The AI should disappear into the product.

For the current implementation, it is acceptable to prototype decomposition with deterministic or local logic if needed.

Keep the system modular so an LLM can later be added cleanly.

---

# 36. Product architecture philosophy

Prefer small, clear components over one giant page.

Conceptual component structure:

```text
FocalPointApp
IntroScreen
CaptureScreen
FocusCircle
TaskContent
FocusTimer
CircleRipples
SequenceProgress
HamburgerMenu
ArtworkProgress
ArtworkReveal
Collection
PrepareTomorrow
```

These names are suggestions, not requirements.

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
2. Inspect the live prototype if browser access is available.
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

# 43. Launch update (December 2026, branch `feature/launch-update`)

Added on top of the Gradient zen version. The rules above still hold.

- **Softer planet edge.** The rim lobes (`.planet-flare`) and core swells (`.planet-swell`) run at ~60% strength with a softer blur.
- **Today's steps.** A separate layer (`components/StepsLayer.tsx`) listing the current sequence: finished steps dimmed, steps ahead draggable (pointer or arrow keys), reworded by tapping, removed with ×. Max 7 shown. Opened from the progress dots or the menu, never during a running/paused interval. It is a secondary view, not a checklist to execute from: focus still shows one action. Reducer actions: `reorder`, `editAction`, `deleteAction` (removing steps never triggers a reveal).
- **Circular duration dial.** Before starting, dragging around the planet's rim changes the focus length (`lib/dial.ts`: 3, 5, then 5-minute steps to 90; 30° per step). Haptic tick where supported, a large live readout, keyboard arrows on the focused slider. Gesture only; the circle's look is unchanged.
- **Accounts (optional).** Supabase magic link or Google (`lib/auth.ts`, loaded lazily). Signed in, progress syncs as `users/u_<id>.json`; signed out, as the anonymous device code. `lib/server/identity.ts` resolves who is calling.
- **Focal Point Plus (draft, off by default).** `lib/server/entitlements.ts` keeps `meta/<key>.json` in Blob: 14-day trial from first contact, then 3 AI breakdowns a week on the free plan (enforced in `/api/decompose` only with `BILLING_ENABLED=true`). Paddle checkout (`lib/billing.ts`, sandbox, placeholder price ids) behind `NEXT_PUBLIC_BILLING_ENABLED`; `/api/billing/webhook` verifies Paddle's signature and updates the plan. One calm Plus screen: when the trial ends (once, never mid-task) or the weekly allowance runs out. Free plan shows the 3 newest finished artworks; the rest stay saved.
- **Install as an app.** `app/manifest.ts`, icons in `public/icons`, `public/sw.js` (offline shell; `/api` never cached), install layer with one-tap install where offered and iPhone/Android steps.

- **Full-screen planet.** `Planet` has a `fill` stage: it scales (`--fill-k`, measured on resize) until the farthest screen corner sits inside 46% of its radius, so its dark core covers the screen. The artwork reveal, the Gallery and Today's steps open on it (`.layer.on-fill`, light text, AA checked on rendered frames). These layers always use the blue palette. Closing fades the layer (`is-leaving`, 0.4 s), then shrinks the planet back; texts and menus stay hidden (`is-settling`) until it is at its normal size.
- **Today's steps button.** Inside the planet, under "I'm stuck", only before a focus interval starts (never while the timer runs or is paused).
- **Paintings.** The reveal still happens only at the END of a streak (several tiles together, unchanged). Artworks are famous public-domain paintings listed in `public/paintings/paintings.json` (title/artist in he+en, year, ratio, Commons file name); `lib/paintings.ts` picks a random one not used yet. Shown on a paper sheet (`.paper`, soft shadow, square corners); the cover is square white tiles with thin lines and the small focal point mark centred across them. `scripts/fetch-paintings.mjs` downloads the images from Wikimedia Commons. Artworks from before have no `paintingId` and keep the generative look (`lib/artwork.ts`). Only add art that is public domain or yours (e.g. no Picasso, Matisse, Dalí, Kahlo, Magritte).
- **Gallery** is the new name for Collection (גלריה). It shows the painting in progress, finished paintings with title, artist and year, and the total of finished streaks (`streaksDone`, never reset, not tied to days).

- **No helper sentence above the planet.** The caption line ("Write it all down…" and the others) was removed on every screen at the user's request.
- **No zoom when typing.** Every input and textarea is at least 16px, so iOS Safari does not zoom into the field. Do not go below 16px on fields.

Still placeholder: Paddle price ids and client token; Supabase project.
