# Changelog

All notable changes. Dates are in Australian Eastern time.

## [0.1.1] - 2026-12-16

### Added
- Administrators can create accounts with a temporary password (no email needed); the user must set their own password at first sign-in.

### Fixed
- Email links from Supabase's default templates now work: `/auth/confirm` accepts PKCE `?code=`, and invite links carrying tokens in the URL fragment are completed by the new `/auth/callback` page. Custom SMTP and custom templates are no longer required.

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
