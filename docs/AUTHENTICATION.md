# Authentication and permissions

## Accounts

- **Invite** (admin page): creates the Supabase user, sends an invite email and sets the profile to Active with a role and optional staff ID.
- **Self-register** (`/register`): allowed only for domains in `ALLOWED_SIGNUP_DOMAINS`. The user confirms their email, then waits on `/pending` until an administrator approves and picks a role.
- A database trigger (`handle_new_user`) creates a `profiles` row with status `pending` and no role for every new login.
- Statuses: `pending`, `active`, `suspended` (signed out everywhere, blocked) and `archived`.

## Roles

| Role | Can |
| --- | --- |
| `super_admin` | Everything; only role that can grant `super_admin` |
| `training_admin` | Approve, invite, suspend; see all progress; export |
| `trainer` | See all progress and export (read-only) |
| `learner` | Own training and own records only |

## Enforcement (three layers)

1. `src/proxy.ts`: signed-out users are sent to `/login`. This is a convenience only.
2. Pages and actions call `requireActiveUser` / `requireAdmin` / `requireProgressViewer` (`src/lib/auth.ts`).
3. Postgres row-level security: browsers can only `select`, and only their own rows unless their role is staff. All writes go through server actions using the secret key after step 2.

## Email links

Every email link goes to `/auth/confirm?token_hash=...&type=...`, which verifies the token and redirects only to same-site paths. The hosted project's email templates must use this format ([DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)).
