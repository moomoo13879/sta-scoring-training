# Technical debt and proof-of-concept shortcuts

Each item was a deliberate shortcut. None is hidden in the code without a note.

| # | Shortcut | Why | Planned fix |
| --- | --- | --- | --- |
| 1 | Training content is Markdown/JSON files in `content/`, versioned by a hash of the file | Fastest way to author and review content; versions still recorded on every attempt | Database-backed content with admin editor and review workflow (Stage 4) |
| 2 | Role is a single column on `profiles` | Four fixed roles are enough for the trial | `roles`, `permissions`, `user_roles` tables (Stage 2) |
| 3 | Trainers see all learners | No groups yet | `groups`, `group_members`, `group_trainers` and narrower RLS |
| 4 | No MFA | Keeps the trial simple | Supabase TOTP MFA, required for staff roles |
| 5 | No Airtable sync | Not needed to prove the concept | Outbox and scheduled upsert (see architecture proposal) |
| 6 | Answer key from one scorer | Concordance scorers not yet recruited | Concordance series and majority key with ambiguity flags |
| 7 | Database types are not generated; queries return untyped rows | Supabase type generation needs a hosted project | `supabase gen types` in CI |
| 8 | Lesson HTML rendered with `dangerouslySetInnerHTML` | Content comes only from the reviewed repository | Sanitise once content comes from an editor |
| 10 | No custom SMTP; trial accounts use admin-issued temporary passwords | Supabase's free sender only reaches team members | Microsoft 365 SMTP or a transactional email service |
| 9 | Self-registration is enforced in the app; the Supabase sign-up API is still open | Pending accounts have no role and see nothing | Disable public sign-ups in Supabase, and create accounts through the server |
