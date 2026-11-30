# My School Journey

An app that helps a learner tell the story of their school years. Term results are typed in, and become charts, strengths, focus areas, patterns and career ideas, with extramurals alongside. A copy of each report card can be kept for the record. Parents are the usual buyers, learners are the daily users.

Status: first version. The database is on Neon and tested, and the web app can sign in, add learners and school years, enter term marks and show the My Story chart.

## Repo layout

| Path | What it is |
|---|---|
| `db/migrations/` | The database: schema and security rules, the CAPS subject list, and the grants |
| `app/` | The phone-first web app (Vite, React). See `app/README.md` |
| `db/tests/` | Tests that run the migrations on a plain Postgres |
| `docs/data-model.md` | The data model explained: decisions, CAPS coverage, queries for each screen, open questions |
| `docs/neon-setup.md` | How to create and migrate the Neon project |

## Running the database tests

Needs Postgres 15+ and `psql`:

```bash
PGHOST=localhost PGUSER=postgres db/tests/run.sh
```

This creates a throwaway database called `journal_test`. Every line should end in `ok`.
