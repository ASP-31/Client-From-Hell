# Client From Hell

**Three impossible clients. Ten days. One inbox from hell.**

You're a freelance web developer trying to survive 10 days with three nightmare clients. Every reply is a trade-off: say yes and you burn out, push back and you go broke. AI writes each client message in character and judges whatever you type; the game engine clamps every number and owns all the rules.

Built solo for **Larpathon, Dec 22, 2026**.

> **Devpost, two sentences:** Freelancers like me juggle clients who keep adding unpaid work, pay late and drain our patience, and every reply is a trade-off between cash and sanity. Client From Hell turns that into a playable game where AI-written clients react to your replies, and you survive 10 days by balancing scope, patience and cash.

---

## Play

```bash
npm install
npm run dev
```

Open http://localhost:3000. No login, no tutorial — the first message starts the game.

> No API keys needed to play. With `GEMINI_API_KEY` / `GROQ_API_KEY` unset, the game automatically runs on built-in scripted client messages and a deterministic local judge, so the full loop works offline.

### Modes

- **Daily Client** — everyone gets the same fixed scenario each day (keyed to the IST calendar date, seeded so the run is identical for all players). Share your score and dare a friend to beat it.
- **Random Run** — a fresh randomised run with a new request order.

### The cast

- **Mr. Logo** — wants the logo bigger. Every time. Cheap but endless.
- **Mrs. Next-Week** — always pays "next week". Pays well, when she pays. Invoices clear two nights later only if her patience is still at 40+.
- **Mr. Quick Call** — a "5-minute call" that eats the whole afternoon. High scope pressure.

### Moves

- **Accept** — patience up, scope up.
- **Push back** — scope down, patience down.
- **Quote extra** — asks the client to pay more for the request, but risks them leaving. The odds of a yes improve with their patience. In free text, a firm-but-polite "push back" or a charming reply that mentions the outstanding invoice can also collect Mrs. Next-Week's unpaid invoices.
- **Ghost** — a gamble: quiet day, nagging, or worse.
- **Free text** — type anything. The AI reads tone and intent and returns a structured JSON judgment (`verdict`, `scopeChange`, `patienceChange`, `cashChange`, `reaction`, `nextMessage`); the engine clamps the numbers and applies them.

### Meters, win, lose

| Meter | Meaning | Up | Down |
| --- | --- | --- | --- |
| **Scope** | Unpaid extra work piling up. **100 = burnout.** | Accepting "small changes" | Push back, quote extra |
| **Patience** (per client) | Current client mood, shown as a face | Helpful, quick replies | Pushing back, ghosting, delaying |
| **Cash** | Your money. **≤ 0 = broke.** | Clients pay | Nightly rent/food ($28), final clawbacks when a client leaves |
| **Days** | Time left. | — | One tick each night |

- **Win:** survive 10 days with cash > 0, scope < 100 and at least one client still around. Ranks from *Barely Employed* up to *Underpaid Legend*.
- **Lose:** cash hits ≤ 0 (**Starving Artist, LLC**), scope hits 100 (**Certified Doormat**), or all three clients leave (**Professionally Unbookable**).

---

## AI execution

One endpoint — `POST /api/turn` — handles everything. It is the only place the AI is called.

| Layer | Role |
| --- | --- |
| **Gemini** (`gemini-2.5-flash`, JSON response mode, thinking off) | Primary provider for `opening` (first message), `narrate` (client reaction to a button move) and `judge` (free-text reply). |
| **Groq** (`llama-3.3-70b-versatile`, JSON object mode) | Automatic backup if Gemini fails, times out, rate-limits or returns invalid JSON. |
| **Scripted fallback** | Hardcoded in-character lines and a deterministic heuristic judge (`lib/judge.ts`). Used when keys are missing or both providers fail — the game never blocks on AI. |

**What the AI does:** writes every client message in that client's fixed persona (1–2 sentences), reacts to button moves, and judges free-text replies for tone and content (polite, firm, rude, clever, off-topic).

**What the AI never does:** control the game. For button moves the engine ignores AI numbers entirely. For free-text replies every AI-returned number is clamped to a per-verdict, per-client range before it touches state (e.g. an "accept" can never add more scope than the request's cost; a "charm" can never mint more cash than what's actually unpaid; patience can never exceed 100 or leave a client in an impossible state). Win/lose, invoices, nightly costs, client exits and scoring are all enforced in `lib/engine.ts`.

Timeouts are 5.5s (Gemini) and 5s (Groq) per turn; the response includes `source` (`gemini` / `groq` / `scripted`) and `providers` flags so the UI can show which brain answered.

---

## Architecture

```
app/
  api/turn/route.ts     single API endpoint: status | start | move
  layout.tsx            metadata, fonts, viewport
  page.tsx              renders <GameClient />
  opengraph-image.tsx   dynamic social card (1200×630)
  twitter-image.tsx     re-export of the OG card
  globals.css           hand-written design system + responsive layout
components/
  GameClient.tsx        orchestrator: phases, staged beat reveal, shake, persistence, overlays
  Landing.tsx           hero, cast cards, mode launch buttons
  Chat.tsx              chat timeline, bubbles, chips, typing indicator, night cards
  Composer.tsx          quick move buttons + free-text input
  Sidebar.tsx            desktop meters, day pips, client roster
  MobileHud.tsx         compact mobile meters + owed invoices
  Meters.tsx            animated scope / cash / patience meters
  GameOver.tsx          score count-up, rank, breakdown, share (Web Share → clipboard → fallback)
  Avatar.tsx, Icons.tsx, useDelta.ts
lib/
  engine.ts             server-authoritative rules, clamps, night phase, scoring, sanitisation
  clients.ts            tunables, personas, request catalogue, daily plan builder
  judge.ts              local heuristic free-text judge + verdict classifier
  ai.ts                 Gemini + Groq REST calls, prompt builders, output validation, fallbacks
  replies.ts            scripted in-character lines
  rng.ts                seeded deterministic RNG (daily runs + quote/ghost rolls)
  mood.ts, format.ts, storage.ts, types.ts
scripts/
  simulate.ts           balance harness (bots play thousands of runs)
  judge-check.ts        local judge regression tests
  win-sequence.ts       prints today's Daily plan + winning button sequence
```

**State model.** The server is stateless: the client holds the full `GameState` (persisted in `localStorage` under `cfh:run:v3` so a refresh mid-run resumes) and sends `{ action, state, move }` with each turn. `POST /api/turn` validates and sanitises the incoming state, resolves the move deterministically in the engine (using the state's seed for rolls), optionally asks AI to narrate/judge, applies clamped effects, runs the night phase, and returns `{ ok, state, stage, source, providers }`. The game is fully replayable from state + moves; daily runs are identical for everyone.

**No client-side trust for rules.** The UI only renders what the engine returns. Even a hand-crafted POST cannot exceed scope, mint cash or skip a day.

---

## Environment variables

Copy `.env.example` to `.env.local` and fill in what you have. Everything is optional.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Primary AI provider key (Google AI Studio). |
| `GEMINI_MODEL` | Override Gemini model. Default `gemini-2.5-flash`. |
| `GROQ_API_KEY` | Backup AI provider key (Groq). |
| `GROQ_MODEL` | Override Groq model. Default `llama-3.3-70b-versatile`. |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical origin for social metadata. Inferred on Vercel from `VERCEL_PROJECT_PRODUCTION_URL`; falls back to `http://localhost:3000`. |

The landing screen shows a pill with the active AI source ("Gemini + Groq", "Scripted mode", etc.) so judges can see at a glance what's answering.

---

## Scripts & checks

```bash
npm run typecheck     # strict TypeScript
npm run build         # production build
npm run check:judge   # 23 local judge regression checks
npm run simulate      # balance the game: bots play thousands of seeded runs
npm run daily:win     # today's Daily plan + the winning smart-button sequence
```

Balance snapshot from `npm run simulate` (2000 runs each):

| Bot | Win rate |
| --- | --- |
| Smart buttons | ~74% |
| Smart free text | ~64% |
| Mixed | ~62% |
| Random buttons | ~4% |
| Quote every turn | ~0.3% |
| Always accept / always push back / always ghost | 0% |

The spread is the point: thoughtful balancing (mostly accepting, pushing back right before scope bites, quoting strategically) wins; lazy single-strategy play loses.

---

## Deploy to Vercel

1. Push this repo to GitHub (or run `vercel` from this folder).
2. Import it in Vercel — zero config needed (Next.js App Router; `/api/turn` runs on the Node.js runtime with `maxDuration = 20`).
3. Add `GEMINI_API_KEY` and `GROQ_API_KEY` in Project Settings → Environment Variables (both optional but recommended for the full AI experience).
4. Deploy. `NEXT_PUBLIC_SITE_URL` is not required on Vercel.

---

## Known limitations

- **No persistent leaderboard.** Daily runs are deterministic and shareable, but scores live on the player's device; the optional Supabase leaderboard from the GDD is not included.
- **Free-text judging without keys** uses a deterministic keyword/pattern heuristic rather than an LLM — good enough to be fair and fun, but the real nuance comes from Gemini/Groq.
- **Client state is trusted for shape, not values.** The API validates and clamps incoming state, but as a single-player local-state game it does not (and cannot) stop a determined player from editing their own saved run. Daily mode fairness relies on the seed, not on anti-cheat.
