# VoteLens: Follow My Vote

VoteLens is an independent civic-tech web app for Nigerian voters, built for the 2027 general elections.
Its main feature, **Follow My Vote**, follows one voter and one polling unit through the election:

1. **Before**: check you are on the register, get your PVC, and plan election day, with links only to official INEC sites.
2. **On the day**: note the result posted at your polling unit (Form EC8A).
3. **After**: check that your unit's result on INEC's IReV portal matches what was posted at the unit, and that the ward total announced at collation matches the units in that ward.

Other tools give national dashboards or incident reports. VoteLens answers one question for one voter: did my unit's result reach INEC intact?

> VoteLens is not affiliated with INEC and does not present itself as official. A difference found by these checks is a reason to look closer, not proof of fraud.

## Key dates

From INEC's revised timetable (Electoral Act 2026). They are stored in [`lib/followmyvote/calendar.ts`](lib/followmyvote/calendar.ts); check them against [inecnigeria.org](https://inecnigeria.org) if INEC revises them again.

| Date | Milestone |
| --- | --- |
| 15 Dec 2026 | Certified voter register published |
| 29 Dec 2026 | Notice of poll |
| 14 Jan 2027 | Presidential campaigns end |
| **16 Jan 2027** | Presidential and National Assembly elections |
| **6 Feb 2027** | Governorship and State Assembly elections (8 off-cycle states vote State Assembly only; the FCT has no election that day) |

## Features

### Follow My Vote (`/follow`)

A public page that needs no account. It is built for phones on slow connections.

- **Your polling unit**: enter your unit code (`SS/LL/WW/PPP`, e.g. `24/09/05/011`). The page checks the code, names the state, and shows which elections are on your ballot on each date. The code is saved on your device only.
- **Countdown** to the next election, in Nigeria time.
- **Readiness checklist**: register check, PVC, election-day plan and the result to watch for. Your progress is saved on your device. It links only to INEC domains, because fake INEC portals circulate.
- **Result check**: type the figures from the sheet posted at your unit and from IReV, or let AI read a photo of each sheet. VoteLens checks that:
  - each sheet adds up: party votes against total valid votes, valid plus rejected against votes cast;
  - votes cast are no more than accredited voters, and accredited voters are no more than registered voters;
  - the two records match, party by party and box by box.

  A box left blank counts as unknown, never as zero: the checks that need it are skipped and the page says so. You can share the outcome on WhatsApp.
- **Reminders by email** (optional, double opt-in): a reminder to check the register, one on the eve of each election, and one the week after each election to check your unit's result.
- **Languages**: English, Hausa, Yoruba and Igbo. The three Nigerian-language versions are **drafts that native speakers have not reviewed yet**, and the page says so when one is chosen. The page opens in English; it never switches to the browser's language on its own.

### Ward collation check (`/follow/collation`)

INEC has said that ward, LGA and state collation results (EC8B/EC8C) will **not** be published on IReV in 2027; only polling-unit sheets (EC8A) will be. So this tool works from what citizens can see:

1. Enter the ward totals announced at the collation centre.
2. Enter each unit's EC8A figures from IReV, typed or read from a photo.
3. VoteLens adds the units up and compares the sum with the announced totals, party by party.

An announced total that is **lower** than the units' sum is always flagged. A **higher** total is only a warning until every unit in the ward has been entered. Everything stays in the browser (localStorage); nothing is sent to a server except photos for reading.

### AI reading of result-sheet photos

A photo of an EC8A sheet (handwritten) or an IReV screenshot is shrunk in the browser and sent to [NEAR AI](https://cloud.near.ai). The default model is `Qwen/Qwen3-VL-30B-A3B-Instruct`. The model only copies what is on the sheet; the verdict always comes from VoteLens's own checks in [`integrity.ts`](lib/followmyvote/integrity.ts).

- **Validation:** the reply is reduced to numbers and party acronyms. Each figure is cross-checked against the number written in words beside it. Boxes that were overwritten are left blank.
- **Highlighting:** boxes filled by AI are highlighted. Sharing stays locked until the voter confirms they have compared them with the sheet.
- **Privacy:** photos are never stored or logged.
- **Accuracy:** on 5 real handwritten sheets the model read 88 of 90 boxes correctly. One box was left blank. One was misread, and the arithmetic check then flagged that sheet.

### Other pages

- `/privacy`: a draft privacy notice under the Nigeria Data Protection Act 2023.
- `/follow/confirm` and `/follow/unsubscribe`: each needs a button press, because email scanners open GET links.
- `/`: the home page, linking to Follow My Vote.
- Old `/register` and `/dashboard/*` links redirect to `/follow`.

## How data is handled

- **Collected:** the minimum. No VIN, PVC number, date of birth, or anything about how someone voted.
- **Reminder sign-ups:** these store only a contact (email), the polling unit code, the consent version and timestamps. A sign-up is active only after the person clicks the confirmation link. Unconfirmed sign-ups older than 7 days are deleted the next time anyone signs up, so there is no separate clean-up job. Unsubscribing deletes the row at once.
- **Tokens:** confirmation tokens are stored only as SHA-256 hashes. Unsubscribe links are HMAC-signed.
- **Rate limits:** 10 sign-ups an hour per IP, 3 a day per contact, and 20 photo readings an hour per IP. They are keyed by HMACs, not raw IPs or contacts.
- **Logs:** contacts and photos are kept out of logs and error responses.
- **Enumeration:** the sign-up API gives the same answer for new and already-subscribed contacts.
- **Database access:** tables have row-level security on with no policies. All access goes through RPC functions that only the service role can run.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript (strict)
- Tailwind CSS v4 (design tokens in [`app/globals.css`](app/globals.css)), [lucide-react](https://lucide.dev) icons
- Jest + Testing Library (`next/jest`)
- [Supabase](https://supabase.com) Postgres, used through PostgREST with plain `fetch` (no client library)
- [Resend](https://resend.com) for email, [NEAR AI](https://cloud.near.ai) for photo reading
- Vercel hosting and Vercel Cron for the daily reminder job

## Getting started

Requires Node.js 20.9 or later (Next.js 16) and npm.

```bash
git clone https://github.com/El-swaggerito/votelens.git
```

```bash
cd votelens
```

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:3000/follow>. With no environment variables set, the polling-unit lookup, checklist, result check and ward check all work. Reminder sign-ups answer "not switched on yet", and the photo buttons are hidden.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Run the Jest tests |
| `npm run test:watch` | Tests in watch mode |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check |

## Configuration

Copy [`.env.example`](.env.example) to `.env.local` and fill in what you need. All variables are server-only: never prefix them with `NEXT_PUBLIC_`. `/follow` is a static page, so **redeploy after changing them**.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | Reminders | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Reminders | Service-role key; keep it secret |
| `FOLLOW_TOKEN_SECRET` | Reminders | 32+ random characters (`openssl rand -base64 48`). Changing it breaks unsubscribe links already sent |
| `SITE_URL` | Reminders | Public address, e.g. `https://votelens.ng` (`http://localhost:3000` allowed locally) |
| `RESEND_API_KEY` | Reminders | Resend API key |
| `FOLLOW_EMAIL_FROM` | Reminders | e.g. `VoteLens <reminders@votelens.ng>`; the domain must be verified in Resend |
| `CRON_SECRET` | Daily reminder job | 32+ random characters; Vercel sends it as `Authorization: Bearer …` |
| `NEAR_AI_API_KEY` | Photo reading | Leave unset to hide the photo buttons |
| `NEAR_AI_VISION_MODEL` | Photo reading (optional) | Any NEAR AI model that accepts images |

Reminders also need the operator's name and contact email in [`lib/site.ts`](lib/site.ts). Until those are filled in, sign-ups stay off. The privacy notice needs them too.

### Database

Run the migrations in [`supabase/migrations/`](supabase/migrations) on your Supabase project, in order:

1. `20261207000000_follow_subscriptions.sql`: the subscriptions table.
2. `20261208000000_follow_double_opt_in.sql`: double opt-in, rate limits, and the RPC functions.
3. `20261209000000_follow_reminders.sql`: the reminder log, plus claim and release functions.

These have been tested on PGlite (Postgres 16) but **not yet on Supabase itself**. Before launch, run them on a Supabase project and try a real sign-up and a reminder run.

### Reminder job

[`vercel.json`](vercel.json) runs `GET /api/follow/reminders` every day at 07:00 UTC (08:00 in Nigeria).

- **Batches:** each run sends due reminders in batches of 100 through Resend's batch API and stops starting new batches after 45 seconds.
- **Duplicates:** each reminder goes to each sign-up once, even if the job is retried.
- **Volume:** one run sends a few thousand emails at most, and anything left over goes out the next day inside the reminder's window. Check your Resend plan's daily quota, and schedule the job more often if sign-ups grow.

## API

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/follow` | POST | Reminder sign-up. Answers 202 (confirmation sent), 400, 429 or 503 |
| `/api/follow/confirm` | POST | Confirm a sign-up with its token |
| `/api/follow/unsubscribe` | POST | Unsubscribe (also one-click `List-Unsubscribe`) |
| `/api/follow/read-sheet` | POST | Read a result-sheet photo (JPEG/PNG/WebP data URL) |
| `/api/follow/reminders` | GET | Daily reminder job; needs `Authorization: Bearer $CRON_SECRET` |

## Project structure

```
app/
  page.tsx                 Home page
  follow/                  Follow My Vote, plus collation/, confirm/, unsubscribe/
  privacy/                 Privacy notice
  api/follow/              Sign-up, confirm, unsubscribe, read-sheet, reminders
components/follow/         Page components (result check, ward check, checklist, language picker…)
lib/followmyvote/          Domain logic, kept free of React and tested
  pollingUnit.ts           Parse and normalise PU / ward codes, INEC state codes
  calendar.ts              Election dates, Nigeria-time day maths, what's on each ballot
  readiness.ts             Voter checklist and official INEC links
  integrity.ts             Result-sheet, comparison and collation checks
  collationForm.ts         Ward form -> collation check
  sheetReader*.ts          AI photo reading and validation
  numberWords.ts           Cross-check figures against numbers written in words
  signupService.ts …       Double opt-in, tokens, rate limits, Supabase store
  reminders.ts …           Reminder schedule, messages, sender
  i18n/                    en / ha / yo / ig dictionaries (en.ts is the source)
  __tests__/               Unit tests
lib/site.ts                Operator name and contact (must be filled in)
supabase/migrations/       Database schema
```

## Translations

The dictionaries are in [`lib/followmyvote/i18n/`](lib/followmyvote/i18n). `en.ts` and `tools.en.ts` are the source. Each other language must have exactly the same keys, and tests enforce this.

- **Check results:** each finding carries structured details, so it can be rendered in any language. A test makes sure the English rendering is word for word what the checks produce.
- **Dates:** month and weekday names come from the dictionaries, because many browsers lack Hausa, Yoruba and Igbo date data.
- **Still English only:** the browser tab title, the confirm and unsubscribe pages, the emails and the privacy notice.

To mark a language as reviewed, set `reviewed: true` for it in [`i18n/index.ts`](lib/followmyvote/i18n/index.ts), but **only after a native speaker has checked it**. Until then, the page shows the draft notice.

## Project rules

- Never present VoteLens as official or INEC-affiliated. Link only to INEC domains: `inecnigeria.org`, `cvr.inecnigeria.org` and `inecelectionresults.ng`.
- Don't invent data, statistics or APIs. There is no documented public IReV API; check INEC's terms before any scraping or automated collection.
- Collect the minimum, only with explicit consent, and keep personal data out of logs.
- Stay politically neutral. Party rows are entered by the user, with no ordering or colours that favour anyone.

## Before launch

- [ ] Fill in [`lib/site.ts`](lib/site.ts) (operator name and contact email) and confirm the retention date in the privacy notice.
- [ ] Create the Supabase project and run the three migrations.
- [ ] Verify the sending domain in Resend.
- [ ] Set the environment variables on Vercel.
- [ ] Try a real sign-up, confirmation, unsubscribe and reminder run.
- [ ] Get the Hausa, Yoruba and Igbo text reviewed by native speakers.
- [ ] Move the two home-page images now loaded from `lh3.googleusercontent.com` into `public/`, or drop them.
- [ ] Re-check the election dates against INEC.

## Roadmap

- WhatsApp reminders, once a WhatsApp Business sender and approved message templates are in place.
- LGA-level collation (adding up ward totals), and possibly pooling entries from many citizens. Pooling needs storage, moderation and a check of INEC's terms.
- After the election: link each polling unit to its elected representatives and track their promises and projects.

## Licence

No licence has been chosen yet. Until one is added, all rights are reserved by the authors.
