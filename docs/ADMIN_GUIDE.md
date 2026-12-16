# Administrator guide

## First administrator

1. Register at `/register` with an address in `ALLOWED_SIGNUP_DOMAINS`, and confirm the email.
2. In Supabase > SQL Editor, run (with your email):
   ```sql
   update public.profiles set status = 'active', role = 'super_admin' where email = 'you@example.com';
   ```
3. Sign in again. You now see **Administration**.

## Everyday tasks

- **Add** someone: Administration > Invite someone. Choose:
  - *Create with a temporary password* (works without email set-up): note the password shown once and give it to the person in person or by phone. They choose their own at first sign-in.
  - *Send an email invitation*: needs custom SMTP in Supabase (see DEPLOYMENT_GUIDE).
- **Approve** a self-registration: Administration > Waiting for approval > choose role > Approve.
- **Suspend** or reactivate: the link at the end of the person's row. Suspension signs them out.
- **Export**: Download progress (CSV).

Completing training is not competency sign-off. Record sign-off outside the platform until that feature is built.
