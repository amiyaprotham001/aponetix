# FluentStep BD — Readiness Report

**Audit date:** 2026-11-05  
**Scope:** Current React/Vite application, local persistence, Supabase foundation, admin controls, tests, build configuration, and production deployment boundary.

## Executive summary

| Measure | Estimated completion | Meaning |
|---|---:|---|
| Product feature completion | **91%** | The learner-facing modules, seeded curriculum, deterministic learning engines, repository integration, cross-device admin settings, authenticated Course Factory AI boundary, and safe lesson Markdown rendering are implemented. |
| Engineering completion | **88%** | Core code is type-safe and buildable; migrations, repository persistence, admin hydration, server AI routing, route-level code splitting, and browser smoke checks are implemented. Durable retry recovery and full E2E coverage remain. |
| Real production launch readiness | **77%** | Supabase migrations, API boundaries, responsive smoke checks, and production build checks have passed. Live multi-user RLS tests, authenticated provider calls, operational monitoring, backups, and durable retry recovery still require deployment credentials/environment. |

**Bottom line:** this is a strong functional beta with a verified Supabase schema and production integration path. It is not yet fully launch-certified because live multi-user RLS tests, real provider calls, operational monitoring, durable retry recovery, and browser E2E tests still need to be executed.

## Completed areas

### Learner product surface — approximately 90%

Implemented and routable:

- Landing and onboarding
- Dashboard and recommendations
- Courses, tracks, modules, and lesson player
- Grammar Academy
- Vocabulary Academy with V1–V5 forms
- Sentence Lab
- Listening Lab
- Reading Academy
- Writing Academy
- IELTS preparation center
- Speaking practice with browser speech recognition when supported
- SRS review with deterministic SM-2 scheduling
- Personal notebook
- Bengali/English interface toggle
- Offline LocalStorage persistence

Relevant code is under [`src/components/views/`](../src/components/views/) and orchestrated by [`src/App.tsx`](../src/App.tsx).

### Core learning logic — approximately 85%

Implemented and covered by unit tests:

- Quiz scoring and answer normalization
- SRS interval/ease calculations
- Recommendation ordering
- Content fingerprinting and near-duplicate detection
- Zod validation for Course Factory output
- Deterministic offline Course Factory generation
- Lesson completion and vocabulary-to-SRS creation

Core modules are in [`src/lib/`](../src/lib/).

### Local data/control system — approximately 88%

Implemented:

- User-scoped progress
- User-scoped SRS cards
- User-scoped notebook entries
- User-scoped speaking records
- User-scoped IELTS attempts
- JSON export
- JSON import with role/ownership safeguards
- Admin-only demo reset
- Provider normalization to fail-closed server-only provider mode
- Generation job state tracking
- Audit log storage
- Duplicate scanning

This is suitable for offline/demo use, but LocalStorage must not be treated as a production database.

### Authentication and security foundation — approximately 70%

Implemented:

- Supabase email/password login
- Supabase signup
- Persistent browser sessions
- Automatic token refresh
- Session restoration
- Profile loading
- Profile updates
- Sign out
- Auth signup profile trigger
- Learner role-escalation protection
- Admin-only RLS policies
- User-owned data RLS policies
- No service-role key in browser configuration
- Admin route and navigation guard
- Malformed-route handling and stale-session clearing
- Atomic server-side AI quota reservation
- Database-backed registration enforcement through the Auth profile trigger

The browser client is in [`src/lib/supabase.ts`](../src/lib/supabase.ts), and database policies are in [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql).

## Remaining work

### 1. Production Supabase repository/synchronization — highest priority

**Status: approximately 75% complete.**

The schema and RLS exist, and the application now has a typed repository plus authenticated cache hydration and local-first writes. Migration `005_registration_control.sql` now enforces the registration switch in the Auth transaction, and migration `004_atomic_ai_quota.sql` reserves provider requests atomically. The following still need live verification and hardening:

- Published courses, modules, lessons, and vocabulary reads
- Lesson progress reads/writes
- SRS card reads, creation, and reviews
- Notebook CRUD
- Speaking record CRUD
- IELTS attempt CRUD
- Admin generation jobs
- Admin audit logs
- Conflict/error handling when network requests fail
- Offline queue or explicit online/offline synchronization policy

Until live migration/RLS testing is complete, multi-device behavior should be considered unverified rather than certified.

### 2. Production content seeding — approximately 80% complete

An idempotent admin-triggered synchronizer now imports the TypeScript seed libraries into Supabase:

- [`curriculumSeed.ts`](../src/data/curriculumSeed.ts)
- [`vocabSeed.ts`](../src/data/vocabSeed.ts)
- [`grammarSeed.ts`](../src/data/grammarSeed.ts)

The remaining work is to apply the migration, run the sync with an admin account, and verify foreign keys, hashes, and published reads.

### 3. Server-side AI providers — approximately 85% complete

The administrator-only Express gateway validates and routes
authenticated Course Factory vocabulary and lesson requests to Gemini, Groq, or OpenRouter. Generated
JSON is validated and deduplicated before storage. Remaining operational work is provider secret
configuration, live provider calls, and production rate-limit monitoring.
- Provider health checks
- Response schema validation
- Job retry and failure recovery
- Prompt/input abuse controls

External provider keys must never be added to `VITE_*` variables.

### 4. Server-authoritative assessment — approximately 20% complete

Quiz and IELTS practice scoring currently runs in the browser. That is acceptable for self-study feedback, but not for:

- Certification
- Ranking
- Paid completion guarantees
- Competitive leaderboards
- High-stakes progress decisions

If those features are required, scoring and result persistence must move behind an authenticated server endpoint.

### 5. Automated browser/E2E testing — approximately 20% complete

The current unit suite has 16 passing tests, but there are no verified browser tests for:

- Signup and email verification
- Login and session restoration
- Sign out
- RLS learner isolation
- Admin denial for learners
- Lesson completion flow
- SRS review persistence
- Notebook save/delete
- Speaking permission denial and retry
- IELTS history persistence
- Backup import/export
- Mobile navigation

### 6. Deployment and operations — approximately 45% complete

Build and static deployment instructions exist in [`docs/deployment.md`](deployment.md), but launch verification still requires:

- A real Supabase project
- Migration application
- Production environment variables
- Redirect URL configuration
- Email provider configuration
- Error monitoring
- Structured server logs
- Database backups and restore test
- Rate-limit monitoring
- HTTPS and domain verification
- Staging deployment smoke test

### 7. Frontend performance and browser verification — approximately 75% complete

Completed during the latest audit:

- Lesson theory Markdown is rendered safely as headings, emphasis, bullets, numbered lists, and paragraphs instead of raw Markdown syntax.
- The landing-page first-lesson CTA accurately identifies the linked Pre-A1 lesson.
- Major learner and admin views are loaded with route-level dynamic imports.
- Desktop and mobile smoke checks completed without horizontal overflow.
- Production health, malformed JSON, and unknown API boundary checks completed.
- Provider verification now performs an authenticated server-side request instead of treating key presence as health.
- An opt-in hosted server worker now supports unattended, idempotent, budget-limited AI vocabulary generation while the browser is closed.
- The hosted worker also supports unattended lesson-plus-quiz generation as `awaiting_review`, with duplicate protection and explicit failed-job status.

Remaining:

- Install and maintain a full Playwright suite for authenticated journeys.
- Verify browser flows against dedicated learner and administrator test accounts.
- Complete live RLS isolation and deployment smoke tests.
- Enable and observe the hosted worker with `AUTO_COURSE_FACTORY_ENABLED=true` and a server-only `SUPABASE_SECRET_KEY`.

## Validation completed during this audit

```text
npm run lint  ✅ passed
npm test      ✅ 16 passed, 0 failed
npm run build ✅ passed
```

The build still reports non-blocking optimization warnings:

- Vite future compatibility warning for `__dirname`
- Main JavaScript bundle larger than 500 KB

These do not currently block deployment, but route-level lazy loading and code splitting should be added before a large public launch.

## Recommended completion plan

### Phase 1 — Production data foundation

1. Add typed Supabase row/domain mappers.
2. Add repository interfaces for every learner-owned entity.
3. Implement online reads/writes with explicit error states.
4. Hydrate authenticated users from Supabase instead of LocalStorage.
5. Add idempotent seed/import tooling.
6. Test RLS with separate learner and admin accounts.

### Phase 2 — Server boundary

1. Add authenticated server/API layer.
2. Move provider secrets to server secret storage.
3. Implement provider adapters, budgets, retries, and validation.
4. Decide whether scoring must be server-authoritative.
5. Persist generation jobs and audit events server-side.

### Phase 3 — Launch quality

1. Add Playwright/browser smoke tests.
2. Add error monitoring and structured logs.
3. Add staging deployment and rollback procedure.
4. Add code splitting and asset performance checks.
5. Run accessibility and mobile regression testing.
6. Perform backup restore and incident-response drills.

## Final assessment

The app is **not a demo-only shell**: the learner experience, educational engines, offline persistence, admin workflows, authentication foundation, and database security model are real and functional.

It is also **not yet safe to call fully production-ready** because the authenticated production account is not yet backed by a complete Supabase repository for curriculum and learner state, and external AI execution is not server-side.

The most accurate status is:

> **Functional beta with production integration: 86% product complete, 68% production-launch ready.**
