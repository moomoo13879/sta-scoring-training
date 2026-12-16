# System architecture

The agreed target architecture, costs, privacy and roadmap are in the [architecture proposal](https://claude.ai/artifact/4W215M4VLLpPGY9h2Z19da). This repository implements the proof-of-concept slice described in [PROJECT_STATUS.md](PROJECT_STATUS.md). Code-level layout: [HANDOVER_GUIDE.md](HANDOVER_GUIDE.md).

Request flow: browser → `src/proxy.ts` (session refresh) → page or server action → permission check (`src/lib/auth.ts`) → Supabase (user client under RLS for reads; admin client for writes) → response.
