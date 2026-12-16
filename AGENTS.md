# Instructions for AI assistants working in this repository

Read `docs/HANDOVER_GUIDE.md` and `docs/PROJECT_STATUS.md` first. They, not any chat history, are the record of decisions.

- Never add raw sleep-study files (`.edf`, `.rml`, `.lck`, `.bdf`) or PDFs, even anonymised. `npm run check:raw` must pass.
- Never use the Supabase secret key in browser code; writes of learning records go through server actions (`src/features/*/actions.ts`).
- Database changes are new files in `supabase/migrations/`; add policy tests to `supabase/tests/10_rls_test.sql`.
- Update the docs and `CHANGELOG.md` in the same change as the code.
- Do not claim something was tested unless the command was run and passed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
