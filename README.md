# CivicTrack

A grievance portal: citizens file complaints, department officers work their queue, and an admin oversees everything.

- **Web:** React 19 + Vite + Tailwind (`src/`)
- **API:** FastAPI (`api/index.py`), also deployable as a Vercel Python function
- **Database:** Neon Postgres (`db/migrations/`)
- **Sign-in:** Neon Auth; the API verifies each access token and reads the role from the database
- **Priority:** built-in rules in `api/_lib/priority.py` (no external service, no keys)

## Run locally

Needs Node 22+ and Python 3.12+. Copy `.env.example` to `.env` and fill it in (or run `neon env pull`).

```bash
npm install
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements-dev.txt   # Windows; use .venv/bin/python elsewhere
.venv/Scripts/python scripts/migrate.py

.venv/Scripts/python -m uvicorn api.index:app --port 8021 --env-file .env
npm run dev
```

## Accounts and roles

Everyone who signs up is a citizen. Officers and admins sign up first, then get a role from the command line:

```bash
python scripts/grant_role.py --email officer@example.com --role officer --department 1 --code MUN-001
python scripts/grant_role.py --email admin@example.com --role admin
```

Admins sign in at `/admin`.

## Pages

| Path | Who | What |
|---|---|---|
| `/` | Everyone | What the portal does and 15 sample complaints with photos |
| `/citizen`, `/complaints/new` | Citizen | Own complaints, file a new one with a live priority preview |
| `/dept` | Officer | Dispatch board for one department: Submitted, Assigned, In progress, Resolved |
| `/admin/dashboard` | Admin | Load by department, weekly totals, time to resolve, every complaint |
| `/complaints/:id` | Signed in | Photo, matched priority rules and progress |

"Assigned" is a submitted complaint that its department has accepted. It is derived from the update time, so it needs no
extra column.

`scripts/seed_roles.py` creates demo accounts and the sample complaints. It is safe to run again. The public page shows
the same samples from `src/data/showcase.json` (built by `scripts/showcase.py`), never real citizens' reports.

Photos in `public/images/civic/` are free-licensed. Authors and licences are listed at `/photo-credits` and in
`src/data/photo-credits.json`.

## Priority rules

Each rule in `RULES` has a weight and a plain label. The score is the strongest issue, plus a little for each extra
issue, vulnerable people, wide impact and long duration, minus a penalty for words such as "minor".
Danger to life is never softened. 80+ is Critical, 50+ High, 25+ Medium, otherwise Low.
The rules read English text only.

```bash
python -m unittest discover -s tests -t .
```

## Deploying

Set `DATABASE_URL`, `NEON_AUTH_BASE_URL` and `NEON_AUTH_JWKS_URL` in the host, run the migrations, and trust the
site's origin in Neon Auth: `neon neon-auth domain add https://your-domain`.

## Known limits

- Photos are stored in Postgres (2 MB cap, shrunk in the browser). Object storage is the better long-term home.
- Lists show the latest 500 grievances and refresh by polling every 10 seconds.
- No rate limiting and no email verification yet.
