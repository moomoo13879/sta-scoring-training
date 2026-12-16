# Testing

| Suite | Command | Needs | Covers |
| --- | --- | --- | --- |
| Unit | `npm test` | Node | Quiz marking, `.rml` parsing, kappa (hand-worked case), progress summaries, CSV escaping, content validation, sign-up domain rules |
| Database policies | `npm run test:db` | PostgreSQL 15+ binaries (not root) | RLS: learners see only their own rows, cannot write or promote themselves; anon sees nothing |
| Pipeline | `.venv/bin/python -m pytest pipeline/tests` | Python venv | EDF reading, de-identification checks |
| End-to-end | `npm run test:e2e` | `npx supabase start`, app on :3000, Chrome | Register → email confirm → pending → approve → lesson → quiz → drill → G3 comparison → manager view and CSV; access denials; default-template links (PKCE confirm, password reset, email invite); temporary-password accounts |

Optional: set `E2E_STUDY_85069_RML=/secure/path/85069.rml` to also run the real whole-night comparison (expects 100%).

Last full run: 16 Dec 2026. All suites passed: 26 unit, the database policy script, 3 pipeline and 6 end-to-end tests (including the optional 85069 step).
