# My School Journey: web app

Phone-first web app (Vite, React, TypeScript). It talks straight to Neon: Neon Auth for sign-in and the Neon Data API for the data. The database's row level security decides what each person can see, so there is no separate server to run.

## What works so far

Four tabs, styled like the original screen designs:

- **Journey:** Grades 12 down to 8 as a timeline (always all five, with a placeholder to add any grade not recorded yet), with the current year, term average, change since last term, strongest and focus subjects, and the years ahead
- **Add marks:** pick a year and a term, enter each mark, add subjects from the full CAPS list or your own
- **My story:** the dark "story so far" card, term bars, where you shine and where to focus, most improved, and a pattern finder (for example "Term 3 dipped in Grade 8 and Grade 9, but held up in Grade 10"), with an All years or one-grade filter
- **Subject story:** tap a subject to see its marks term by term, change since last term, best mark, its own pattern, a dashed goal line, and extramural bars underneath
- **Family:** the parent summary (average and change, going well, needs support, worth celebrating, questions to ask), what the learner shares, links to Extramurals and Career pointers, plus switching learners, adding a learner and sign out
- **Extramurals:** add activities by school year and term range, with an optional role or achievement
- **Career pointers:** the CAPS career fields matched against the latest mark in each subject a field usually asks for, as ideas to explore and never decisions

Not built yet: report card copies (needs file storage in Neon), learner logins, subscriptions.

## Run it on Windows

You need Node.js 20 or newer (`winget install OpenJS.NodeJS.LTS`, then reopen PowerShell).

```powershell
cd C:\src\MySchoolJourney\app
copy .env.example .env.local
notepad .env.local        # paste the two Neon addresses, save
npm install
npm run dev
```

Open the address it prints (http://localhost:5173) on your PC. To try it on your phone, run `npm run dev -- --host` and open the PC's network address on the phone (same Wi-Fi). Your Neon Auth settings must allow that address (see below).

## The two addresses (Neon console)

- `VITE_NEON_AUTH_URL`: the **Auth** tab, the Auth URL (ends in `/auth`)
- `VITE_NEON_DATA_API_URL`: the **Data API** tab, the Data API URL (ends in `/rest/v1`)

If sign-in fails with a "not allowed" or origin error, add `http://localhost:5173` to the trusted origins or domains in the Auth settings.

## Before first use: apply the newest migration

`db/migrations/20261130000000_current_user_id_neon.sql` makes the security rules read the signed-in user from Neon's own function. Run it once in the Neon SQL Editor, the same way as the other three.

## Deploying

See `docs/deploy-netlify.md`.

## Known risks to check on the real project

- Sign-in cookies are set by Neon's domain, and Safari on iPhone can block these third-party cookies. If sign-in works on a PC but not on an iPhone, the fix is to proxy sign-in through our own domain.
- The Data API behaviour was tested here against a stand-in, not a live Neon project.
