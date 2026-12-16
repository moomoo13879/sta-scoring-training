# Project status

_Last updated: 16 Dec 2026_

**Stage:** proof of concept (v0.1.0), ready for a one-employee trial once hosted.

## Done and tested

| Area | State | Evidence |
| --- | --- | --- |
| Accounts, approval, roles | Working | End-to-end test (register, confirm email, pending, approve, role checks) |
| Lesson and knowledge check | Working; content is draft | Unit tests for scoring; end-to-end quiz run |
| G3 `.rml` comparison | Working on study 85069 | The real 85069 `.rml` scores 100% against its own key (759 epochs) |
| Staging drill | 37 epochs (8 each of W, N2, N3 and REM; 5 of N1) | End-to-end run; images served only to signed-in users |
| Manager view and CSV | Working | End-to-end test; learners get 403 on the export |
| Security policies | Learners see only their own records | `npm run test:db` and end-to-end checks |
| Server writes on hosted Supabase | Fixed in 0.1.2 (explicit `service_role` grants) | `npm run test:db` now fails without the grants with the same error seen in production |

## Not yet done (by design for the proof of concept)

- **Not hosted yet.** Needs Magnus's Supabase and Vercel accounts ([DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)).
- **Airtable sync** is planned but not built; the CSV export covers reporting for the trial.
- **MFA** is not enforced yet (planned for Stage 2).
- **Admin content editor:** content is edited as files in `content/`.
- **Competency sign-off:** not built. Results are practice feedback only.
- **Concordance consensus:** the 85069 key is one scorer's reference scoring, and no epochs are marked as experts split.
- Trainer groups: trainers currently see all learners.

See [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) for shortcuts taken.

## Next recommended task

Deploy to Supabase (Sydney) and Vercel, invite the trial employee, and collect feedback. Then do Stage 2 of the roadmap (MFA, trainer groups) and the clinical review of the lesson content.
