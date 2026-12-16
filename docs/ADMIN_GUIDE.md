# Administrator guide

## First administrator

1. Register at `/register` with an address in `ALLOWED_SIGNUP_DOMAINS`, and confirm the email.
2. In Supabase > SQL Editor, run (with your email):
   ```sql
   update public.profiles set status = 'active', role = 'super_admin' where email = 'you@example.com';
   ```
3. Sign in again. You now see **Administration**.

## Everyday tasks

- **Invite** someone: Administration > Invite someone. They get an email to set a password, and their account is active straight away.
- **Approve** a self-registration: Administration > Waiting for approval > choose role > Approve.
- **Suspend** or reactivate: the link at the end of the person's row. Suspension signs them out.
- **Export**: Download progress (CSV).

Completing training is not competency sign-off. Record sign-off outside the platform until that feature is built.
