# Authentication and permissions

## Accounts

- **Admin-created** (admin page), two methods:
  - *Temporary password*: `auth.admin.createUser` with a random 16-character password and `app_metadata.must_change_password = true`. `requireActiveUser` sends the user to `/set-password` until they change it; the flag is then cleared with the admin client. No email needed.
  - *Email invite*: `auth.admin.inviteUserByEmail` (needs custom SMTP for non-team addresses).
  Either way the profile is set to Active with a role and optional staff ID.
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

Every email link ends at `/auth/confirm`, which accepts:

- `?code=` (PKCE, Supabase default templates for sign-up and reset). It must be opened in the same browser that made the request; otherwise the user sees "link expired" on the login page.
- `?token_hash=&type=` (the custom templates in `supabase/templates/`).
- Neither: it redirects to `/auth/callback`, which reads `#access_token` (invite links) in the browser and sets the session.

Redirects are limited to same-site paths. Local development uses the default templates too, so the end-to-end tests cover what hosted users receive.
