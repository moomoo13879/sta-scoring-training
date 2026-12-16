# Database schema

Source of truth: `supabase/migrations/*.sql`. Summary:

| Table | Key columns | Who can read (RLS) |
| --- | --- | --- |
| `profiles` | `id` (= auth user id), `email`, `full_name`, `staff_id` (unique), `role`, `status`, `approved_by/at` | Own row; staff read all |
| `lesson_progress` | `user_id`, `module_slug`, `lesson_slug`, `content_version`, `completed_at` (unique per user and lesson) | Own; staff |
| `quiz_attempts` | `user_id`, `quiz_slug`, `content_version`, `score`, `max_score`, `passed`, `pass_mark`, `responses` | Own; staff |
| `practical_attempts` | `user_id`, `exercise_slug`, `kind` (`g3_compare` or `epoch_drill`), `content_version`, agreement, `kappa`, `learner_labels`, `confusion`, `discordant` | Own; staff |
| `audit_log` | `actor_id`, `action`, `target_id`, `details`, `created_at` | Admins |
| Storage `epoch-images` | `<exercise>/<item>.png` | No browser access; served by `/practice-image/...` |

Rules: attempts are never updated or deleted by the app, and `content_version` records exactly which content was answered. Browser roles have `select` only. The server role (`service_role`, used with the secret key) is granted `select`, `insert`, `update` and `delete` explicitly in `20261216000400_grant_service_role.sql`, because newer Supabase projects no longer grant `public` tables to the Data API roles automatically. Every new table needs the same explicit grants.

Helper functions: `current_app_role()`, `is_admin()` and `can_view_all_progress()`. They are `security definer` so that policies can check roles without recursion.
