# FluentStep BD — Deployment Guide

## Production Build
```bash
npm run build
```
Generates production-optimized static assets in `dist/`.

## Full-stack server

For authenticated server-side AI generation, build the frontend and start the Express server:

```bash
npm run build
npm start
```

### Container deployment

The repository includes a production `Dockerfile` for Cloud Run or another
Node-compatible container host:

```bash
docker build -t fluentstep-bd .
docker run --rm -p 3000:3000 --env-file .env.production fluentstep-bd
```

Set the server environment variables from `.env.example` in the host secret
manager. Do not copy `.env.local` into an image or commit any secret. After
deployment, verify `GET /api/health` returns HTTP 200 before routing user
traffic. A 503 response means the server is intentionally refusing production
traffic because required Supabase server controls are missing.

Before linking or pushing migrations with the Supabase CLI, the Supabase project must be
active. If the CLI reports `project is paused`, an organization administrator must resume
the project in the Supabase Dashboard first; the CLI has no safe local bypass for a paused
database. Then run:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

The production server serves the built frontend and API from one Node process. `PORT`
defaults to `3000`; do not expose the Vite development server publicly. For local development,
run `npm run dev` on port `5173` and `npm start` separately on port `3000`.

The server exposes `POST /api/ai/generate`, requires a Supabase bearer token, validates the
request with Zod, and reads Gemini, Groq, and OpenRouter secrets only from server environment
variables. Never provide those provider secrets through `VITE_*` variables.
Administrators can use `POST /api/ai/providers/verify` to perform a real authenticated
provider request; a key being present in `/api/health` only means it is configured, not that
the key or selected model is valid.
Apply all Supabase migrations, including `003_security_and_content_controls.sql`, before
opening the application to learners. That migration prevents questions from unpublished
lessons being read through the public API, sanitizes the public question view so answer keys
are not returned, and creates quiz-attempt tables. Quiz submissions are authenticated and
scored by the Express server using the private answer key before progress is updated.
Live Supabase RLS verification is still required before launch.
For unattended generation, set `AUTO_COURSE_FACTORY_ENABLED=true`, provide the server-only
`SUPABASE_SECRET_KEY`, and keep the Node server running on a worker-capable host. The worker
runs at the configured interval, enforces a daily job limit, uses idempotency keys, validates
and deduplicates vocabulary, and stores generated records as usable vocabulary plus a persisted
generation job. Set `AUTO_COURSE_FACTORY_TASK=generate_lesson` to generate one lesson and
its quiz as `awaiting_review`; AI lessons remain review-gated before publication.
Use `GET /api/health` for a no-auth readiness check; it reports Supabase configuration and
whether each provider secret is configured without returning secret values. The AI endpoint
also applies per-admin rate limiting and returns `429` with `Retry-After` when exceeded.

## Deployment Targets
1. **Google Cloud Run (Recommended for AI Studio):**
   - Automatically serves the applet via container.
   - Inject `GEMINI_API_KEY` through Cloud Run secret manager.

2. **Vercel / Netlify (frontend only):**
   - Framework preset: Vite / Static HTML.
   - Build command: `npm run build`
   - Output directory: `dist`
   - Configure a separately hosted API and `/api` rewrites/CORS; publishing `dist` alone
     does not run Express, provider verification, AI generation, or the unattended worker.
