# Deployment guide (trial)

## 1. Supabase

1. Create a free account at supabase.com, then a project in region **Sydney (ap-southeast-2)**. The region cannot be changed later.
2. Apply the schema: `npx supabase link --project-ref <ref>` then `npx supabase db push`. (Or paste each file in `supabase/migrations/`, in order, into SQL Editor.) Include `20261216000400_grant_service_role.sql`: without it, saving any result fails with a server error.
3. Auth > URL Configuration: Site URL = your Vercel address; add `https://<your-site>/**` to redirect URLs.
4. Auth > Email Templates: copy `supabase/templates/confirmation.html`, `invite.html` and `recovery.html` into Confirm signup, Invite user and Reset password. They point links at `/auth/confirm`.
5. Auth > Providers > Email: confirm email on; minimum password length 12.
6. Built-in email is rate-limited and meant for testing. It is fine for a one-person trial; set up custom SMTP before wider use.

## 2. Vercel

1. Import the GitHub repository. Framework: Next.js.
2. Environment variables (Production and Preview), see `.env.example`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `ALLOWED_SIGNUP_DOMAINS`.
3. Settings > Functions > Region: Sydney (`syd1`).
4. Plan: Hobby is for personal, non-commercial use. Use Pro (US$20/month) while STA staff use it.

## 3. Content images

Upload drill images to the new project ([ADD_A_STUDY.md](ADD_A_STUDY.md), step 5).

## 4. First administrator

See [ADMIN_GUIDE.md](ADMIN_GUIDE.md#first-administrator).

## Rollback

Vercel > Deployments > previous deployment > Promote to Production. Database migrations are forward-only. Write a new migration to undo one.
