# Architecture decisions

Short records of decisions and why. Newest first. Full proposal: [architecture proposal](https://claude.ai/artifact/4W215M4VLLpPGY9h2Z19da).

| # | Date | Decision | Why |
| --- | --- | --- | --- |
| 9 | 2026-12-16 | Epoch images in a private Supabase Storage bucket, served through an authenticated route | Rendered images of real studies stay out of git and away from public URLs |
| 8 | 2026-12-16 | `.rml` parsed in the browser; only epoch labels are sent | The learner's study file never leaves their computer |
| 7 | 2026-12-16 | Learning records are written only by server actions with the secret key; browsers have read-only access under RLS | A learner cannot forge a score through the database API |
| 6 | 2026-12-16 | Next.js Cache Components switched off | Almost every page depends on the signed-in user; plain request-time rendering is simpler to maintain |
| 5 | 2026-12-16 | Proof of concept on free tiers using the target stack | Trial code grows into the product instead of being thrown away (Magnus chose the "full loop" option) |
| 4 | 2026-12-16 | Content as files for v0.1 (see TECHNICAL_DEBT #1) | Speed; version hash keeps history honest |
| 3 | 2026-12-16 | Supabase in Sydney (`ap-southeast-2`) | Australian data residency; region cannot change later |
| 2 | 2026-12-16 | Airtable becomes a one-way reporting copy, not a store | One source of truth; avoids sync conflicts |
| 1 | 2026-12-16 | Next.js + Supabase + Vercel instead of a static site | Accounts, roles and server-side permission checks need a server |
