# Security and privacy

## Raw study data

- Raw studies (`.edf`, `.rml`, `.lck`, audit XML) live only in STA's secure storage. They are **never** committed, uploaded to the platform, or kept in shared folders longer than needed.
- `.gitignore` blocks these types, and `npm run check:raw` (run in CI) fails on forbidden extensions, EDF headers or files over 5 MB.
- The pipeline refuses studies whose EDF patient field is not anonymised or whose `.rml` is not marked `Anonymous="true"`.
- What reaches the cloud: stage labels per epoch (in `content/practical/*`) and rendered signal images (private bucket). Neither contains names, dates or device details.
- Learner `.rml` files are parsed in the browser; only epoch labels are sent.

## Personal information

Staff names, emails, staff IDs and training results are personal information under the Privacy Act and the APPs. Data is held in Supabase Sydney. For the trial: use real names only with the employee's knowledge, and give them a short collection notice that explains what is stored and who can see it.

## Controls in place

- Row-level security on every table; browsers have read-only access to their own rows.
- Scores are calculated on the server; quiz answers are never sent to the browser before submission.
- Secrets live only in environment variables. The secret key is imported only by `server-only` modules.
- Redirects are limited to same-site paths; CSV export protects against spreadsheet formula injection.
- Audit log of approvals, invites, suspensions, submissions and exports.
- Pages are marked `noindex`.

## Before real launch (beyond the trial)

MFA for staff roles; disable open Supabase sign-ups (TECHNICAL_DEBT #9); custom SMTP for email; backup and restore drill; privacy officer review.

## Reporting a problem

Tell Magnus (project owner) straight away. If personal information may have been exposed, follow STA's data breach procedure (Notifiable Data Breaches scheme).
