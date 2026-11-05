# FluentStep BD — AI Provider Setup

## Supported Providers
1. **Google Gemini API**
   - Models: `gemini-2.5-flash`, `gemini-2.5-flash-lite`
   - Setup: Configured through `GEMINI_API_KEY` environment variable.
2. **Groq Cloud API**
   - Models: `llama-3.3-70b-versatile`
   - Setup: Configured via hosting environment variable `GROQ_API_KEY`.
3. **OpenRouter Free Tier**
   - Models: `meta-llama/llama-3.2-3b-instruct:free`
   - Setup: Configured via `OPENROUTER_API_KEY`.
4. **Deterministic Offline Mock Provider** (Default in the browser build)
   - Built-in and requires no API key or network access.

All three external providers can be configured at the same time. The Course Factory uses the
selected enabled provider and can be switched by an administrator. Provider free tiers, quotas,
model availability, and billing rules are controlled by the provider and can change; the app does
not assume unlimited free usage.

## Quota & Budget Protection
- Providers can be individually disabled or paused globally via the Master Admin Control Center (`/admin`).
- Each provider tracks daily usage count against configured ceilings.

## Safe default

No offline mock provider is available. Once Supabase is configured for a
real deployment, the mock provider is disabled and Course Factory jobs require a configured external provider.
This prevents production jobs from silently creating demo content.

## Production integration

Use a server-side adapter (for example, a protected API route or a separately deployed backend) to:

1. Read the provider secret from the server environment or a secret manager.
2. Authenticate the current user and authorize administrator-only generation controls.
3. Enforce timeout, retry, daily budget, and request-size limits.
4. Validate the provider response against the Course Factory schemas before returning it.
5. Record provider usage and failures without returning the secret to the browser.

The current repository includes the authenticated server adapters and validation/deduplication logic. The browser
never receives provider secrets, and a production generation job fails explicitly when no external provider is
configured. Provider availability must be confirmed through `/api/health` and an authenticated admin generation
test.
