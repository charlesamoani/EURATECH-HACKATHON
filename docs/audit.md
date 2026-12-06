# Cachet audit (6 December 2026)

Written before the "master product" pass, to record what existed and in what state.
Status words: **working** (built and tested), **partial** (works but limited), **sample only**
(runs on fictional samples, real input needs configuration), **stub** (placeholder), **missing**.

## Stack

| Part | What is there |
| --- | --- |
| Frontend | Next.js 16.5 (App Router, Turbopack), React 19.3, Tailwind v4, lucide icons, self-hosted fonts |
| State | Zustand persisted to `localStorage` (key `cachet`), Zod schemas in `src/lib/contracts.ts`; export, import, erase on Me |
| Backend | Next.js route handlers in `app/api/*`, each behind `src/lib/guard.ts` (origin check, per-IP rate limit, daily cap, size limit) |
| Database | Neon Postgres through Prisma 7: rate counters (salted IP hash) and pointers to browser-encrypted backups only |
| Storage | Neon Object Storage for encrypted backups (Move to another device) |
| Auth | None by design (CLAUDE.md rule 4): no accounts, no cookies; personal data stays on the device |
| AI | Gemini through `@google/genai`, server-only (`src/lib/ai/client.ts`): structured JSON output validated with Zod, one retry, finish-reason check, token counts logged, never content |
| AI configuration | Not set locally (`/api/config` says `aiConfigured: false`) nor on Vercel (only `DEMO_MODE`, `AI_TIER`, `DAILY_REQUEST_CAP`, `ALLOWED_ORIGIN`) |
| Deploy | Vercel project `cachet-demo`, CSP same-origin only, `no-store` on API answers |
| Tests | Vitest, 21 files, 243 tests: engine, planner, words, glossary, red flags, copy lint, content schema, guard, backups |

## Features

| Feature | State | Notes |
| --- | --- | --- |
| Onboarding (`/start`) | working | Six questions: language, situation, country, arrival, permit, city. City is only "Lille" or "elsewhere". "Work" and "Family" send people to `/not-covered` |
| Journeys | partial | Student arrival (20 steps, deep), student to work (6), short stay to long stay (1), first steps after protection (6). **Worker and Family are empty stubs** |
| Planner, due dates, urgency | working | Deterministic (`src/lib/journey/plan.ts`); dates only from content offsets on the profile's own dates |
| Step statuses | partial | `todo`, `in_progress`, `checked`, `done`, `blocked` in the schema; the UI only toggles done / not done |
| Personal "why this step" lines | working | Rules in `src/lib/personalise.ts`; optional checked AI rewording, off without a key |
| Recommendations ("Cachet noticed") | working | Fixed rules, `src/lib/insights.ts` |
| Reroute after a problem | working | Playbooks; problem read on the device by keyword rules (AI on the paid tier only) |
| Facts registry | working | 47 facts with source, date, checker, confidence; `toVerify` shows no figure |
| Glossary and linking | working | 106 terms linked inside step copy |
| Country comparisons | partial | 38 draft packs plus a sourced Ghana pack. **The landing page hard-codes "Ameli ≈ NHIS in Ghana"**, and `"GH"` is the default nationality in Words, TermLink and onboarding |
| Words lookup | working | Pair, then glossary, then "not in the glossary yet" with an AI option (off without a key) |
| AI assistant (chat) | missing | |
| Pre-Flight document check | sample only | Rule engine is real and deterministic; real files need `AI_TIER=paid` and a key. Rules have no version, jurisdiction or verification date |
| Letter reading | sample only | Red-flag stop is real (keywords); reading real letters needs the AI |
| Map / local services | missing | Nothing; only links to official sites |
| Services & partners | missing | |
| Organisations / business page | missing | |
| Referral tracking, partner dashboard | missing | |
| Move to another device | working when configured | Needs `DATABASE_URL` and `AWS_*`; off on the demo |
| Privacy page | working | Describes the no-account, on-device design |
| Design | working | Dark navy and indigo identity, kept on request after a redesign was reverted |

## Mocked or hard-coded

- The landing "Words" card (Ameli, NHIS in Ghana, same, different) is typed into `app/page.tsx`.
- Demo answers for the 13 fictional samples come from `content/cache/demo.json` by hash.
- Lille-only content (transport, "Lille" city choice, the `student_permit_renewal_lille` pack id).

## Broken or wrong

- Nothing found broken: typecheck, lint and the 243 tests pass on `93345a4`.

## Constraints kept for this pass

The project rules in `CLAUDE.md` stay in force: the model reads and the code decides; every figure and date comes from `content/facts.json`; banned words; no accounts, no analytics scripts, no cookies; fictional samples only; not legal advice, and decision letters stop and hand off to a person.
