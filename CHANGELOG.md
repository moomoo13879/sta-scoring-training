# Changelog

All notable changes. Dates are in Australian Eastern time.

## [0.1.2] - 2026-12-16

### Fixed
- Submitting a quiz (or any result) gave a server error on new Supabase projects. Added migration `20261216000400_grant_service_role.sql` with explicit grants for the server role. The database policy tests no longer grant that role by default, and now check that it can write every learning record.

## [0.1.0] - 2026-12-16 (proof of concept)

### Added
- Next.js 16 app with Supabase Auth: invitations, domain-limited self-registration, administrator approval, four roles, suspend/reactivate, and password reset.
- Database schema with row-level security: profiles, lesson progress, quiz attempts, practical attempts, audit log, and a private epoch image bucket.
- Signal literacy module: one lesson and an 8-question knowledge check (draft, awaiting clinical review).
- G3 `.rml` comparison: parsed in the browser; agreement, kappa, confusion matrix and discordant epochs.
- Study 85069 answer key (single reference scorer) and a 37-epoch staging drill rendered from it.
- Manager progress page and CSV export.
- Python pipeline: de-identification checks, answer key builder, epoch renderer, image uploader.
- Tests: unit, database policy, Python pipeline and end-to-end; raw-data guard.
