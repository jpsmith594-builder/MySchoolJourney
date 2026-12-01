# Setting up the Neon project

The database lives in `db/migrations/`. Applying those files creates the tables, security rules, the CAPS subject list and the grants. Nothing needs to be clicked together by hand.

## What you do (about 10 minutes)

1. **Create the project** at neon.com. Pick the Frankfurt region (the closest to South Africa that Neon offers). Keep the default branch, `main`.
2. **Turn on Neon Auth** (Auth tab) and **the Data API** (Data API tab). Enable email and password sign-in, and Google if you want it. Keep email verification on.
3. **Do this before the migrations:** the Data API must be enabled first, because enabling it creates the `authenticated` role the security rules refer to.
4. **Copy the connection string** from the Connect dialog (the direct one, not the pooled one, for migrations).
5. **Apply the migrations** from this repo, in file name order (every file in `db/migrations/`, oldest first):
   ```bash
   for f in db/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
   ```

## Check it worked

```sql
select count(*) from subjects;          -- 121
select count(*) from subject_aliases;   -- 71
select current_user_id();               -- null in the SQL editor (no token), a user id in the app
```

## What is different from Supabase

| Topic | How it works here |
|---|---|
| User ids | Text, from the sign-in token's `sub` claim, read by `current_user_id()`. Only that one function knows where the id comes from |
| Profiles | The app inserts a profile on first sign-in, as the signed-in user. The policy only allows `id = current_user_id()` with role `parent` or `learner`. There is no trigger on the auth tables |
| Grants | `20261125000200_grants.sql` gives the `authenticated` role table access. Row level security still decides which rows. Signed-out visitors get nothing |
| Report copies | The file goes in object storage, the record in `report_attachments`. The server reads the record with the user's token, and only if the row is visible does it issue a short-lived signed link. Keep the bucket private, 10 MB, PDF and images only |
| Erasure | Deleting a learner removes all rows. Also delete the learner's folder in object storage |

## Still to verify on a real Neon project

These were tested on plain Postgres 16 with the same role and token mechanism, not on Neon itself:

- the Data API puts the token's claims in `request.jwt.claims` (if it uses another setting, change `current_user_id()` only)
- the `authenticated` role name and the grants
- the exact Object Storage setup (credentials, private bucket, signed links)

## Keeping the database and the repo in sync

- Change the database only by adding a new migration file with a later date prefix, never by editing an applied one.
- Neon branches are cheap: test a migration on a branch first, then apply it to `main`.
- Run `db/tests/run.sh` against a local Postgres before applying a migration.
