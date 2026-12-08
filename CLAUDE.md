# VoteLens — project context for Claude Code

@AGENTS.md

## What VoteLens is now

A Nigerian civic-tech web app being repositioned around **Follow My Vote**: one voter,
one polling unit, followed from "am I on the register" through election day to
"did my unit's result reach INEC intact", and (later) through the term of the people elected.
The owner plans to apply for civic-tech grants, so honesty of claims and data protection matter
as much as features.

Key dates (INEC revised timetable, Electoral Act 2026): certified register 15 Dec 2026,
notice of poll 29 Dec 2026, presidential campaigns end 14 Jan 2027,
**presidential + National Assembly 16 Jan 2027**, governorship + State Assembly 6 Feb 2027.
They live in `lib/followmyvote/calendar.ts`; re-check against inecnigeria.org if INEC revises again.

## Why this direction (research summary, Dec 2026)

Crowded already: polling-unit finders (Muryanmu, Mobiliser Nigeria, CredibleVoteNG open API),
national results dashboards (Stears, CivicHive, Citizen Monitors, Yiaga), observer/incident
reporting (CODE's Uzabe, iReportINEC, FactCheckAfrica), mobilisation (Mobiliser, Obidient Connect).
Gap: nothing closes the loop for an individual voter about *their own* unit's result. Turnout was
27% in 2023 and distrust of results is a main reason people stay home.

Important constraint: INEC has said ward/LGA/state collation results (EC8B/EC8C) will NOT be
published on IReV in 2027. Only polling-unit sheets (EC8A) are. So collation checks must use
figures announced at collation centres and entered by citizens/observers, not an INEC feed.

## Stack and commands

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind v4 (design tokens in
`app/globals.css`), Jest via `next/jest`. No backend existed before Follow My Vote.

- `npm run dev` · `npm run build` · `npm test` · `npm run lint` · `npx tsc --noEmit`
- Build, tests and `/follow` were checked locally on 8 Dec 2026. The SQL migrations have NOT been
  run against a real Postgres yet: run them on a Supabase project and try a real sign-up first.

## What was built (uncommitted at handoff — review, then commit)

- `lib/followmyvote/` — pure, tested domain logic:
  - `pollingUnit.ts` parse/normalize PU codes (`SS/LL/WW/PPP`), INEC state codes, collation path
  - `calendar.ts` election milestones, Nigeria-time day maths, what's on the 6 Feb ballot per state
    (8 off-cycle governorship states vote State Assembly only; FCT has no 6 Feb election)
  - `readiness.ts` voter checklist + official INEC links only (fake INEC portals circulate)
  - `integrity.ts` `checkResultSheet` (totals, over-voting vs accreditation),
    `compareResultSheets` (unit poster vs IReV), `checkCollation` (announced vs sum of units,
    coverage-aware: lower-than-sum is always an error, higher-than-sum only a warning while units are missing)
  - `subscription.ts` sign-up validation (+234 E.164 numbers, email, explicit consent, `CONSENT_VERSION`)
  - `subscriptionStore.ts` Supabase via PostgREST `fetch` (no client lib) and RPC functions, server-only
  - Double opt-in: `signupService.ts` (sign-up -> confirmation email -> confirm; unsubscribe deletes
    the row), `tokens.ts` (confirm tokens stored only as SHA-256; unsubscribe tokens = id + HMAC;
    HMAC'd rate-limit keys), `followConfig.ts` (env -> available channels), `messages.ts`,
    `emailSender.ts` (Resend), `server.ts` (wiring). Rate limits: 10/hour per IP, 3/day per contact.
    WhatsApp is never offered until a WhatsApp Business sender exists.
  - `__tests__/` 60 tests, all passing
- `app/follow/page.tsx` + `components/follow/*` — public no-login page: PU code entry, countdown,
  checklist (localStorage), result check tool with WhatsApp share, reminder sign-up.
  Deliberately no framer-motion here: mobile, slow data.
- `app/api/follow/route.ts` (+ `confirm/`, `unsubscribe/`) — sign-up, confirm, unsubscribe. 503 until
  `lib/site.ts` is filled AND every var in `.env.example` is set. Same 202 answer for new and
  already-active contacts (no enumeration). Never log contacts.
- `app/follow/confirm` and `app/follow/unsubscribe` — pages with a button that POSTs (mail scanners
  open GET links), no-referrer + noindex.
- `supabase/migrations/` — subscriptions table (RLS on, no policies), then double opt-in columns,
  `follow_rate_limits`, and RPC functions with EXECUTE revoked from anon/authenticated.
- `app/privacy/page.tsx` — draft privacy notice (NDPA 2023). Retention promise: delete contacts
  after the 2027 elections, by 30 June 2027 — owner to confirm.
- `lib/site.ts` — operator name + contact email, **empty: owner must fill in**.
- `app/page.tsx` — removed unbacked claims ("Official", fake stats, encryption/"INEC Node",
  "Vote History", wrong AI-demo deadline); real stats (103M+ registered, 176,846 PUs, 16 Jan);
  links to /follow and /privacy.
- `.env.example` documents `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.

## Rules for this codebase

- Never present VoteLens as official or INEC-affiliated. Link only to INEC domains
  (`inecnigeria.org`, `cvr.inecnigeria.org`, `inecelectionresults.ng`).
- Don't invent data, statistics, or APIs. There is no documented public IReV API; any
  scraping/ingestion needs a check of INEC's terms first.
- Collect the minimum: no VIN, PVC number, date of birth, or anything about how someone voted.
  Personal data only with explicit consent; keep contacts out of logs and error bodies.
- Stay politically neutral: no party ordering/colours that favour anyone; party rows are user-entered.

## Next steps, in priority order

1. Run build/tests/dev locally; check `/follow` on a phone-sized viewport; commit.
2. Owner fills `lib/site.ts`; set up Supabase, run migration, set env vars on Vercel.
3. ~~Double opt-in + rate limiting~~ done for email (8 Dec 2026). WhatsApp needs a Meta Business
   sender implementing `MessageSender`, plus approved templates.
4. Reminder sender: WhatsApp Business API or an email provider; scheduled jobs for calendar milestones.
   Every message must say how to stop: use `createUnsubscribeToken(id)` for a
   `/follow/unsubscribe?token=` link and a `List-Unsubscribe` header pointing at `/api/follow/unsubscribe?token=`.
   Only send to rows with status = 'active'.
5. Legacy pages: `/register` and `/dashboard/*` are redirected to `/follow` in `next.config.ts` and the
   home page no longer links to them or shows the AI demo. Rebuild on real data or delete them
   (`lib/local-auth.ts` stores passwords in plain text).
6. Hausa, Yoruba, Igbo translations of `/follow`.
7. Collation entry: let observers/citizens enter announced ward/LGA totals and run `checkCollation`.
8. Post-election: link PU → elected representatives → promises/projects (consider partnering with BudgIT's Tracka).
9. Grant application write-up (candidates seen: CivicHive fellowship, AU Civic Tech Fund,
   CIVICUS Digital Democracy Initiative, Election Civic Tech Fund). Check which calls are open.
