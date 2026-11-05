# FluentStep BD — Security & Privacy Safeguards

## 1. Zero Secret Disclosure
- API keys are never placed in browser JavaScript bundles, public environment variables, or local client storage.
- Admin views mask all secret keys.

## 2. Quiz scoring
- Quiz answers are evaluated through the shared deterministic scoring logic (`evaluateQuizSubmission`) and saved in
  the local demo store. A production deployment must move score submission and persistence behind a server-side
  endpoint if scores are used for certification, ranking, or other security-sensitive decisions.

## 3. Row Level Security & RBAC
- Role-based access control enforces least privilege.
- Ordinary learners cannot modify canonical course curricula, access provider settings, or view audit logs.
- The client also guards the admin route and hides admin navigation for learner accounts. In local demo mode,
  the role switcher is intentionally available for verification; production deployments must use the
  Supabase-authenticated role and the migration's server-side RLS policies as the authority.

## 4. Safe AI Rendering
- AI-generated outputs are parsed into structured Zod schemas and rendered as escaped React components, preventing Cross-Site Scripting (XSS).
