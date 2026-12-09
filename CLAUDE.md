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
- Build, tests and `/follow` were checked locally on 8 Dec 2026. Later that day all three SQL migrations
  were applied to PGlite (Postgres 16 in WASM), and their functions, privileges and RLS were exercised
  there. They have NOT run on Supabase itself (PostgREST, real roles, concurrent cron runs): run them on a
  Supabase project and try a real sign-up and a reminder run before launch.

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
- AI photo reading (Dec 2026): `lib/followmyvote/sheetReader.ts` sends a result-sheet photo to NEAR AI
  (OpenAI-compatible, `https://cloud-api.near.ai/v1/chat/completions`, default model
  `Qwen/Qwen3-VL-30B-A3B-Instruct`, override with `NEAR_AI_VISION_MODEL`) and validates the reply into
  numbers + party acronyms only. `sheetReaderService.ts` + `app/api/follow/read-sheet` (20/hour per IP).
  `components/follow/SheetPhotoButton.tsx` shrinks the photo in the browser; `ResultCheck` fills the
  column and highlights AI-filled boxes until the voter edits them. The AI only transcribes; the
  verdict always comes from `integrity.ts`. Photos are never stored or logged.
  The model copies figures AND words and each summary row's printed label; code then cross-checks
  words vs figures (`numberWords.ts`) and maps labels to boxes (`summaryFieldFor`), because Qwen3-VL
  was seen ignoring both rules. It also flags overwritten (corrected) boxes, which are left blank,
  and reads the polling-unit code from its four printed boxes.
  Real-photo test, 8 Dec 2026: 5 handwritten EC8A photos (kept out of git in `test-sheets/`, with
  `ground-truth.json`). Qwen got 88 of 90 boxes right and all 5 unit codes, at 5-8 s per photo (about
  20 s through the dev route). One box was left blank (a shadowed figure). One was wrong: an
  overwritten "23" read as 28, which `checkResultSheet` then flagged as a mismatch.
  Two other NEAR models were unsuitable. Claude Sonnet ignores the JSON schema. GLM returns broken
  JSON on 3 of 5 sheets.
  Because misreads happen, `ResultCheck` hides WhatsApp sharing while any AI-filled box is still
  highlighted, until the voter clicks "I've checked them against the sheet".
  Note: box 8, "Total Number of Used Ballot Papers", is spoiled + rejected + valid, NOT votes cast,
  so it is deliberately unmapped.
- `app/follow/confirm` and `app/follow/unsubscribe` — pages with a button that POSTs (mail scanners
  open GET links), no-referrer + noindex.
- `supabase/migrations/` — subscriptions table (RLS on, no policies), then double opt-in columns,
  `follow_rate_limits`, and RPC functions with EXECUTE revoked from anon/authenticated; then
  `follow_reminder_log` (one row per sign-up + reminder, cascades on delete) with
  `follow_claim_reminders` / `follow_release_reminders`.
- Reminder sender (8 Dec 2026): `reminders.ts` defines 5 reminders tied to `calendar.ts`: register check
  15-28 Dec, eve of each election, and "check your unit's result" in the week after each. The 6 Feb ones
  skip the FCT. Wording is in `messages.ts` (`reminderMessage`): every message has a stop link and
  one-click `List-Unsubscribe` headers, and links only to INEC domains and the site.
  `reminderService.ts` claims 100 sign-ups at a time, sends them through Resend's batch API with an
  Idempotency-Key, and releases the claims if Resend refuses. It stops starting batches after 45 s.
  `app/api/follow/reminders` (GET, `Authorization: Bearer $CRON_SECRET`) runs daily at 07:00 UTC
  (08:00 WAT) via `vercel.json`. One run sends a few thousand emails at most; anything left goes out
  on the next day's run, inside each reminder's window. Check your Resend plan's daily quota, and use
  a more frequent schedule or an external caller if sign-ups grow.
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
4. ~~Reminder sender~~ done for email (8 Dec 2026). To switch it on, set `CRON_SECRET` too and
   deploy. WhatsApp reminders still need a WhatsApp Business sender and approved templates.
5. ~~Legacy pages~~ deleted (9 Dec 2026): `app/register`, `app/dashboard/*`, `lib/local-auth.ts`
   (plain-text passwords), `Sidebar`, and the unused `gsap` packages. `next.config.ts` still redirects
   old `/register` and `/dashboard/*` links to `/follow`. `/follow` removes the old sign-in's
   localStorage keys (`votelens.local-auth.users` / `.session`) on load. The home page still hotlinks
   two AI-generated images from `lh3.googleusercontent.com`: move them into `public/` or drop them.
6. Hausa, Yoruba, Igbo, part 1 (9 Dec 2026). **DRAFTS, not reviewed by native speakers; get each
   checked before promoting them** (set `reviewed: true` in `lib/followmyvote/i18n/index.ts`
   only after review).
   - Covered: `/follow` intro, countdown, step 1 (incl. code errors via `CodeError.reason`), step 2
     checklist, step 4 card, reminder sign-up, footer. Dictionaries are in `lib/followmyvote/i18n/`.
     `en.ts` is the source; it reuses the English in `calendar.ts` and `readiness.ts`. A test makes
     every language match its keys.
   - The language picker is in `FollowHeader` (`components/follow/language.tsx`). The choice is kept
     in localStorage, the page renders in English first and the browser language is never
     auto-applied. Unreviewed languages show a draft notice with a "Switch to English" button.
   - Dates use CLDR month and weekday names stored in each dictionary (`formatDate`): browsers
     often lack ha/yo/ig Intl data. Fonts load the `latin-ext` and `vietnamese` subsets for
     ɓ ɗ ƙ ƴ ẹ ọ ṣ ị ụ.
   - Part 2 (9 Dec 2026): the result check, `/follow/collation` (its own LanguageProvider via
     `CollationCheckPage`), the photo button and every check finding. Each `Issue` carries a typed
     `detail` and each `buildCollation` error a `kind`; `issueText` / `collationErrorText` render
     them. `message` stays the English text, and a test makes English `issueText` equal it. The
     tools' text is in `i18n/tools.<lang>.ts`. Photo errors map from the API's `code`.
   - Still English: page `<title>`/meta, the confirm and unsubscribe pages, emails, and the
     privacy notice.
7. ~~Collation entry~~ ward level done (9 Dec 2026): `/follow/collation` (`CollationCheck.tsx`,
   logic in `lib/followmyvote/collationForm.ts`). The person enters the ward totals announced at the
   collation centre, then each unit's EC8A figures from IReV, typed or read from a photo. It shows
   announced vs sum per party. `checkCollation` now treats blank figures as unknown
   (`unreadAnnounced`, per-unit `unreadParties`), and "higher than the sum" is only an error once
   every unit and figure is in. Drafts stay in localStorage only; nothing goes to a server, and
   sharing is locked while AI-filled boxes are unconfirmed. Not built yet: LGA level (adding up ward
   totals), and pooling entries from many citizens, which would need storage, moderation and
   a check of INEC's terms.
8. Post-election: link PU → elected representatives → promises/projects (consider partnering with BudgIT's Tracka).
9. Grant application write-up (candidates seen: CivicHive fellowship, AU Civic Tech Fund,
   CIVICUS Digital Democracy Initiative, Election Civic Tech Fund). Check which calls are open.
