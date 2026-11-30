# My School Journey: web app

Phone-first web app (Vite, React, TypeScript). It talks straight to Neon: Neon Auth for sign-in and the Neon Data API for the data. The database's row level security decides what each person can see, so there is no separate server to run.

## What works so far

- Create an account and sign in
- Add a learner (first name only)
- Add school years (grade and year), enter term marks for any subject on the CAPS list, or add your own subject
- "My story" chart of term averages with and without Life Orientation, filterable to one year
- Subjects carry over from the previous term so they are only picked once

Not built yet: subject story, career pointers, extramurals, report card copies, learner logins, subscriptions.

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

## Deploying later

`npm run build` produces a static `dist/` folder that Netlify can host. Add the two variables in Netlify, and add the site address to Neon Auth's trusted origins.

## Known risks to check on the real project

- Sign-in cookies are set by Neon's domain, and Safari on iPhone can block these third-party cookies. If sign-in works on a PC but not on an iPhone, the fix is to proxy sign-in through our own domain.
- The Data API behaviour was tested here against a stand-in, not a live Neon project.
