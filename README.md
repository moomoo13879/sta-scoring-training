# STA Scoring Training

Training and competency platform for Sleep Testing Australia (STA) sleep study scorers.

**Status: proof of concept (v0.1).** Built to trial with one employee and support a business case. See [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

What it does today:

- Accounts: administrator invitations, self-registration limited to approved email domains, and administrator approval. Four roles: Super Administrator, Training Administrator, Trainer, Scorer/Learner.
- One foundation module (signal literacy) with a lesson and an 8-question knowledge check, scored on the server.
- Practical scoring from anonymised study 85069:
  - **G3 comparison**: the learner stages the study in Sleepware G3 and drops the saved `.rml` on the site. It is read in the browser, and only the epoch stages are sent. The site reports agreement, Cohen's kappa, a confusion matrix and the epochs to review.
  - **Staging drill**: 37 single-epoch images, mixed across stages, marked against the reference key.
- Manager view of everyone's progress, with CSV export.

Stack: Next.js 16 (TypeScript) · Supabase (Postgres, Auth, Storage) · Vercel · Python pipeline for studies. Rationale: [architecture proposal](https://claude.ai/artifact/4W215M4VLLpPGY9h2Z19da) and [docs/DECISIONS.md](docs/DECISIONS.md).

## Quick start (local)

Needs Node 22+, Docker and Python 3.11+.

```bash
npm install
npx supabase start            # local Postgres, Auth, Storage, Mailpit (emails at http://127.0.0.1:54324)
cp .env.example .env.local    # fill in keys printed by `npx supabase status`
npm run dev                   # http://localhost:3000
```

Then create the first administrator ([docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md#first-administrator)).

## Checks

| Command | What it checks |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Code style and types |
| `npm test` | Unit tests (scoring, comparison, content validation) |
| `npm run test:db` | Database security policies on throwaway PostgreSQL |
| `npm run test:e2e` | Whole journey in a real browser against local Supabase |
| `npm run check:raw` | No raw study files or PDFs in the repository |

## Golden rules

1. **No raw studies in git, ever**: no `.edf`, `.rml` or `.lck` files, even anonymised. No AASM manual and no trainee results. See [docs/SECURITY.md](docs/SECURITY.md).
2. Permissions are enforced on the server and in the database, never only in the browser.
3. Every change updates the docs. [docs/HANDOVER_GUIDE.md](docs/HANDOVER_GUIDE.md) is the starting point for a new developer.
