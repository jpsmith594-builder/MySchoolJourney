# My School Journey

An app that helps a learner tell the story of their school years. Term results are typed in, and become charts, strengths, focus areas, patterns and career ideas, with extramurals alongside. A copy of each report card can be kept for the record. Parents are the usual buyers, learners are the daily users.

Status: working first version. The database is on Neon and tested. The web app has the Journey, Add marks, My story, Subject story, Family summary, Extramurals and Career pointers screens, styled like the original designs. Report card copies, learner logins and subscriptions are still to come.

## Repo layout

| Path | What it is |
|---|---|
| `db/migrations/` | The database: schema and security rules, the CAPS subject list, and the grants |
| `app/` | The phone-first web app (Vite, React). See `app/README.md` |
| `db/tests/` | Tests that run the migrations on a plain Postgres |
| `docs/data-model.md` | The data model explained: decisions, CAPS coverage, queries for each screen, open questions |
| `docs/deploy-netlify.md` | How to put the app online, and the iPhone sign-in check |
| `docs/neon-setup.md` | How to create and migrate the Neon project |

## Running the database tests

Needs Postgres 15+ and `psql`:

```bash
PGHOST=localhost PGUSER=postgres db/tests/run.sh
```

This creates a throwaway database called `journal_test`. Every line should end in `ok`.


## Learner logins
A parent taps **Invite** on the Family screen and shares the code or link. The learner chooses "I'm a learner" when creating an account and enters the code. Learners get the same Journey, Add marks and My story screens plus a **Me** tab (extramural sharing, sign out). Parents keep full access. Apply `db/migrations/20261201000100_learner_invites.sql` to Neon.
