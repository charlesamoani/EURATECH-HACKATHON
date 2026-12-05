# Cachet

Your French paperwork, in your words. Cachet turns a newcomer's situation into a dated plan, explains French admin words through the closest equivalent at home, checks a document set against a fixed list before you send it, and reads French letters in plain words.

**The model reads, the code decides.** The AI only extracts text and fields. Fixed rules in `src/lib/engine` decide every verdict (Looks fine, Please review, Needs fixing, Could not read). The AI never adds a requirement, a fee, a deadline or an equivalent.

Not legal advice.

## Run it

```bash
npm install
cp .env.example .env.local   # DEMO_MODE=true works with no API key
npm run dev                  # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest: engine, planner, words, red flags, copy lint, content schema, demo fixture |
| `npm run facts:check` | Validates `content/facts.json` and lists stale facts |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Apply Prisma migrations to Neon (`prisma migrate deploy`) |
| `npm run db:studio` | Browse the database with Prisma Studio |

Rehearse a date with `?today=YYYY-MM-DD` on any app page.

## Demo path (about 3 minutes)

1. `/` then **Start**: six questions (language, journey, country, arrival, permit, city), then the stamp reveal.
2. **Today**: next step, deadlines, what to bring, phase stamps.
3. Switch **Guided / Standard / Expert** in the header: one content set, three presenters.
4. **Words**: search `Ameli` to see the closest Ghana equivalent, what is the same and what is different.
5. **Pre-Flight Check** then **Load sample files (first try)** then **Check against the list**: RED, AMBER and GREY items with how to fix. Then **Load corrected sample files**: no blocking issues, one item to review.
6. **Letter Scanner**: the prefecture sample stops and hands off to a person. The OFII sample gives a plain summary, dates and a draft.
7. **Me**: export, import, erase, load the sample profile.

## What is real and what is mocked

| Part | Status |
| --- | --- |
| Planner, due dates, urgency, phases | Real, deterministic (`src/lib/journey`) |
| Rule engine and verdicts | Real, deterministic (`src/lib/engine`) |
| Words lookup and Ghana pack | Real content, marked draft until a person from Ghana reviews it |
| Red-flag scan on letters | Real, keyword rules (`src/lib/safety/redflags.ts`) |
| Document and letter reading | Gemini, server-side only. In `DEMO_MODE` the 13 fictional samples are served from `content/cache/demo.json` by SHA-256 hash |
| Real uploads | Off on the free tier (`AI_TIER=free`): samples only. `AI_TIER=paid` plus a consent sheet enables real files |
| Facts (amounts, deadlines) | `content/facts.json`, each with source, date and confidence. Facts marked `toVerify` show no figure |
| Worker and Family journeys | Stubs, routed to `/not-covered` |

## Backend (Neon)

Neon project `steep-fire-89073993`, branch `production`, declared in `neon.ts`.

| Service | Used for | Code |
| --- | --- | --- |
| Postgres, through Prisma 7 with `@prisma/adapter-pg` (node-postgres over the pooled URL) | Rate limit and daily cap counters shared by every server instance (`rate_counters`), and backup pointers (`backups`) | `prisma/schema.prisma`, `src/lib/server/db.ts`, `src/lib/server/counters.ts`, `src/lib/guard.ts` |
| Object Storage, bucket `uploads` (private), through the Files SDK | Backups that the browser encrypted (AES-GCM, key from a passphrase with PBKDF2) before upload | `src/lib/server/storage.ts`, `app/api/backup/*`, `src/lib/backup.ts`, `src/components/MoveDevice.tsx` |

`/api/health` runs a round trip on each service (a Postgres query; write, read and delete of a throwaway object). In production it needs the `x-health-token` header.

Set up a new machine:

```bash
npm i -g neon@latest
neon login
neon deploy            # provisions neon.ts services and pulls env vars into .env.local
npm run db:migrate     # applies prisma/migrations
```

Migrations use the direct (non-pooled) URL; `prisma.config.ts` derives it from `DATABASE_URL` by dropping `-pooler`, or reads `DIRECT_URL`. All credentials are read on the server only.

## Privacy

No accounts, no analytics, no third-party scripts, no cookies. Everything you enter stays in `localStorage` on your device (key `cachet`), with export, import and erase on the Me page. The server database holds only request counters (keyed by a salted hash of the IP, deleted after two days) and, if someone uses Move to another device, a pointer to a backup their browser encrypted with their passphrase. The server never sees the passphrase. Backups expire after 30 days and can be deleted at once. Fonts are self-hosted at build time. Uploaded files are only sent to the AI service when a real upload is enabled and you consent; the server does not log request bodies.

## Add content

**A journey.** Add `content/journeys/<id>.json` following the `Journey` schema in `src/lib/contracts.ts`. Every step needs `copy.guided` and `copy.standard`; `copy.expert` is optional. Put amounts and dates in `facts.json` and reference them with `{{fact:id}}`. Import it in `src/lib/content.ts` and add the id to `JourneyId`. `npm test` validates the schema and the guided-copy rules.

**A country.** Add `content/equivalents/<country>.json` following `CountryPack` and register it in `countryPacks` in `src/lib/content.ts`. Use status `none` with an empty local name where there is no equivalent; never invent one.

**A document check.** Add `content/packs/<id>.json` (slots and rules, `Pack` schema) and messages in `content/messages/en.json`. Add a fixture under `content/fixtures` and a test.

## Layout

```
app/                 routes (landing, /start, /app/*, /help, /legal/*, /api/*)
content/             facts, journeys, glossary, equivalents, packs, messages, cache, fixtures
src/lib/             contracts (Zod), engine, journey planner, words, safety, ai (server-only)
src/store/           Zustand store persisted to localStorage, hooks
src/components/      UI
public/samples/      fictional sample documents (SVG, watermarked SAMPLE)
tests/               Vitest
```

## Decisions

Choices made where the brief left room. The simpler option was taken each time.

- `cacheComponents` is off in `next.config.ts`. The app is client-state heavy and does not need it.
- The plan is derived from the profile and step statuses on every render, not stored.
- Content is written in English. The UI chrome is in English and French.
- Steps in the "before the flight" phase get no due date once the person has arrived.
- shadcn-style primitives (button variants) are hand-written with `cva`; the shadcn CLI was not used.
- Country flags are shown as two-letter code badges, not emoji, for consistent rendering.
- Pre-Flight Check and Letter Scanner live in the desktop rail and on Today; the mobile bottom bar keeps four items (Today, Path, Words, Me).
- Two generic steps were added: `s09b-transport` and `s10b-housing-aid` (the CAF claim), so non-Lille users get a version of those steps.
- Unsupported journeys (Worker, Family) go to `/not-covered` with hand-off contacts.
- Academic year rolls over on 1 September.
- Name matching: similarity of 0.92 or more is a match; 0.85 to 0.92 is "close" and gives Please review.
- A field below 0.6 confidence, or unreadable, gives Could not read. A value the person corrects counts as readable.
- Count banners avoid plurals ("Items to review: 1") so both languages stay correct without plural rules.
- Sample SVGs are marked `-text` in `.gitattributes` so line endings never change their hash.
- Neon was added on request. Rule 4 was narrowed from "no database" to "no personal data on the server in readable form": Postgres holds counters and backup pointers only, and backups are encrypted in the browser.
- Prisma is pinned to 7.10.1 (stable). The `latest` tag on npm points at an 8.0 release candidate.
- Prisma uses node-postgres (`@prisma/adapter-pg`) over Neon's pooled URL, which suits Vercel's Node runtime.
- Rate counters fail open to in-memory counters if the database is unreachable, so a database outage does not take the app down.
- The visual theme moved to bleu, blanc, rouge. Cachet is not a government service, so it never uses the Marianne block, the "République française" mark or official logos.
- Points (XP), levels and the daily streak are a UI device only, derived on the device: 50 per done step, 100 per check with no blocking issue, a level every 250. They never stand for an official status.
- The Path is a Duolingo-style trail: a step with unmet dependencies shows a lock but can still be opened.

## Open items

- Facts marked `toVerify` need a person to check the source and fill the value.
- The Ghana pack and the glossary are drafts: they need review by a person from Ghana and a French admin specialist.
- Real-upload flow (paid tier) is wired but not tested against live Gemini in this branch.
- French content translation of journey steps.
