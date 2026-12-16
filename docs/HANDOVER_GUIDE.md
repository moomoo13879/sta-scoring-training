# Handover guide

Start here if you are taking over this codebase.

## What it is

A web app where STA sleep scorers learn, take knowledge checks, and practise staging against an expert answer key. Read [PROJECT_STATUS.md](PROJECT_STATUS.md) for what works today.

## How it fits together

- **Browser** ↔ **Next.js app** (`src/`, hosted on Vercel): pages are React Server Components; changes go through server actions in `src/features/*/actions.ts`.
- **Supabase**: Auth (logins), Postgres (records, with row-level security) and Storage (epoch images). Schema is in `supabase/migrations/`.
- **Content** (`content/`): modules, lessons (Markdown), quizzes and practical exercises (JSON). See [CONTENT_MANAGEMENT.md](CONTENT_MANAGEMENT.md).
- **Pipeline** (`pipeline/`, Python, offline): turns an anonymised G3 export into an answer key and epoch images. See [ADD_A_STUDY.md](ADD_A_STUDY.md).

## Code map

| Path | Contents |
| --- | --- |
| `src/proxy.ts` | Refreshes the login cookie and sends signed-out users to /login |
| `src/lib/auth.ts` | Who is signed in; `requireActiveUser`, `requireAdmin`, `requireProgressViewer` |
| `src/lib/supabase/` | User client (RLS applies) and admin client (secret key, server only) |
| `src/features/auth` | Sign-in, register, reset, set password |
| `src/features/admin` | Approve, invite, suspend |
| `src/features/content` | Loading and validating content files |
| `src/features/quiz` | Quiz marking (pure functions) |
| `src/features/practical` | `.rml` parsing, comparison and kappa, exercise loading, submit actions |
| `src/features/progress` | Reading progress and summarising it |
| `src/app/(auth)`, `(app)` | Signed-out pages, signed-in pages (`admin/` for staff) |

## Read next

[AUTHENTICATION.md](AUTHENTICATION.md) · [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) · [SECURITY.md](SECURITY.md) · [ASSESSMENT_FRAMEWORK.md](ASSESSMENT_FRAMEWORK.md) · [TESTING.md](TESTING.md) · [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) · [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) · [DECISIONS.md](DECISIONS.md)
