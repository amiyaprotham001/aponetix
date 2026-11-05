# FluentStep BD — AI Course Factory

## Mission
The Course Factory is designed so educators and platform administrators do not have to write thousands of vocabulary entries and lessons by hand. Instead, content is produced systematically according to a structured curriculum blueprint.

## Generation Lifecycle
```
[Blueprint Gap Identified] 
        │
        ▼
[Idempotency Key Computed] ──(Exists?)──> [Reuse Existing Task]
        │
        ▼
[Structured Generation Prompt]
        │
        ▼
[JSON Schema Validation (Zod)] ──(Fails?)──> [Mark Failed & Log]
        │
        ▼
[Deduplication Shield] ──(>0.82 Similarity?)──> [Skip Duplicate Row]
        │
        ▼
[Saved to Canonical Database]
        │
        ▼
[Admin Audit Record Created]
```

## Zero-Cost-First Strategy
The Course Factory defaults to using Gemini Flash or local deterministic generation when API keys are not supplied. Rate limits and daily spending ceilings are strictly enforced by the Provider Control Center.
