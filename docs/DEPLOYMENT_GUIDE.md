# Deployment guide (trial)

## 1. Supabase

1. Create a free account at supabase.com, then a project in region **Sydney (ap-southeast-2)**. The region cannot be changed later.
2. Apply the schema: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
3. Auth > URL Configuration: Site URL = your Vercel address; add `https://<your-site>/**` to redirect URLs.
4. Email templates: **leave Supabase's defaults.** The app accepts the default links (`/auth/confirm` handles PKCE `?code=`, `?token_hash=` and invite fragments via `/auth/callback`).
5. Auth > Providers > Email: confirm email on; minimum password length 12.

### Email without custom SMTP (trial)

Supabase's built-in sender only delivers to members of your Supabase organisation's team, at about 2 emails an hour ([Supabase docs](https://supabase.com/docs/guides/auth/auth-smtp)). So for the trial:

- Create staff accounts on the Administration page with **Create with a temporary password**. No email is sent; hand the password over in person. The user must choose their own password at first sign-in.
- Self-registration and "forgot password" emails reach only Supabase team members until custom SMTP is set up.

### Custom SMTP (before wider use)

Use STA's Microsoft 365 SMTP or a transactional email service (Supabase lists Resend, AWS SES, Postmark, SendGrid, ZeptoMail and Brevo). Enter it in Auth > Emails > SMTP Settings, verify the sending domain, then optionally paste the branded templates from `supabase/templates/`.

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
