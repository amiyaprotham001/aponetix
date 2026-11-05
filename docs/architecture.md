# FluentStep BD — System Architecture

## Overview
FluentStep BD is architected with clear boundaries separating user-facing educational views, deterministic pedagogical engines, multi-provider AI routing, and resilient persistent storage.

```
                          ┌─────────────────────────┐
                          │   Learner Web Client    │
                          │   (React 19 + Tailwind) │
                          └────────────┬────────────┘
                                       │
                ┌──────────────────────┴──────────────────────┐
                │                                             │
      ┌─────────▼─────────┐                         ┌─────────▼─────────┐
      │   Core Pedagogy   │                         │   Administration  │
      │   - Sentence Lab  │                         │   - Course Factory│
      │   - Vocab Academy │                         │   - Provider Hub  │
      │   - SRS (SM-2)    │                         │   - Deduplication │
      │   - IELTS Prep    │                         │   - Audit Logs    │
      └─────────┬─────────┘                         └─────────┬─────────┘
                │                                             │
                └──────────────────────┬──────────────────────┘
                                       │
                    ┌──────────────────▼──────────────────┐
                    │       Persistence Boundary          │
                    │   - Supabase Auth + RLS (production) │
                    │   - LocalStorage (offline fallback) │
                    │   - Normalized schema & migrations  │
                    └──────────────────┬──────────────────┘
                                       │
                    ┌──────────────────▼──────────────────┐
                    │      AI Course Factory Engine       │
                    │   - Zod Schema Validation           │
                    │   - Multi-provider Fallback Router  │
                    │   - Deduplication & Canonical Hashes│
                    └─────────────────────────────────────┘
```

## Decoupled Pure Modules
- **`src/lib/srs.ts`**: Implements the SuperMemo SM-2 algorithm for spaced repetition. Calculates optimal review intervals based on user recall quality (0-5) without external dependencies.
- **`src/lib/scoring.ts`**: Pure function quiz evaluation. Performs text normalization, punctuation removal, and acceptable variant matching.
- **`src/lib/dedup.ts`**: Content canonicalization and deduplication. Computes 64-bit polynomial hash fingerprints and token-level Jaccard similarity.
- **`src/lib/sentenceLab.ts`**: Rule-based parser dissecting English syntax into Subject, Verb Phrase, Object/Complement, and Modifiers with Bengali learner alerts.
- **`src/lib/courseFactory.ts`**: Structured batch generator validating inputs with Zod and queuing background generation jobs.

## Production boundary

When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured, authentication is handled by Supabase
Auth and the profile is loaded from the `profiles` table. The browser never receives a service-role secret.
The migration's RLS policies remain authoritative for privileged data. LocalStorage is retained only as an
offline fallback; it is not a substitute for production synchronization. Curriculum, progress, SRS, notebook,
speaking, and IELTS repository synchronization are implemented through the Supabase data adapter, pending live
migration, RLS, and multi-device verification.

The typed adapter is implemented in `src/lib/repository.ts`. Authenticated app startup hydrates the local cache
from Supabase when the repository is available, while learner writes continue through the local-first service and
are persisted to Supabase asynchronously with explicit console errors on failure. The admin control center can
run the idempotent seed synchronization in `src/lib/seedSync.ts`.

The optional Express server in `server.ts` serves the built Vite app and exposes an authenticated,
administrator-only `/api/ai/generate` endpoint. Provider secrets are read only on the server by
`server/aiGateway.ts`.
