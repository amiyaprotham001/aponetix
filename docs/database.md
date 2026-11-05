# FluentStep BD — Database Schema & Data Integrity

## Migration Files
Database schema definitions are stored in version control under:
`supabase/migrations/001_initial_schema.sql` and `002_admin_settings.sql`

## Core Tables
1. **`profiles`**: Stores learner profile, role (`learner`, `instructor`, `admin`), CEFR target level, streak counter, and interface language.
2. **`courses`**: Top-level tracks (Track A to Track F) with CEFR ranges and Bengali descriptions.
3. **`modules`**: Sub-sections of courses.
4. **`lessons`**: Canonical lesson content including Bengali theory markdown, grammar rules, vocabulary spotlight, and version tracking.
5. **`vocabulary_entries`**: Rich lexical database with 5 verb forms (V1-V5), word families, phonetic IPAs, primary Bengali meanings, and collocations.
6. **`questions`**: Assessment questions with accepted answers and Bengali explanations.
7. **`lesson_progress`**: User attempt records and quiz score percentages.
8. **`srs_cards`**: Spaced repetition tracking with repetition count, ease factor, interval in days, and due dates.
9. **`notebooks`**: User-saved words, sentences, and custom grammar notes.
10. **`speaking_records`**: User-owned speaking practice sessions, transcripts, ratings, and notes.
11. **`ielts_mock_attempts`**: User-owned IELTS practice band results and history.
12. **`ai_provider_configs`**: AI provider configurations, priority, and daily usage counters.
13. **`generation_jobs`**: Resumable generation job states (`queued`, `running`, `validating`, `awaiting_review`, `completed`, `failed`, `skipped_duplicate`).
14. **`admin_audit_logs`**: Chronological audit trail of privileged administrative operations.
15. **`site_settings`**: RLS-protected singleton for cross-device administrator settings.

## Row Level Security (RLS) Policies
- All user-specific tables (`lesson_progress`, `srs_cards`, `notebooks`, `speaking_records`, `ielts_mock_attempts`, `profiles`) have RLS enabled. Learners can
  access only their own records via `auth.uid()`, and learner profile updates cannot change the role. Administrator
  access uses the `is_admin()` security-definer policy helper.
- Public educational content (`courses`, `modules`, `lessons`, `vocabulary_entries`) allows read access for all active learners.
- AI provider configuration, generation jobs, and audit logs are administrator-only.

The Vite application now includes Supabase email/password authentication when public Vite Supabase configuration is
present. Learner and curriculum repository synchronization is still a separate server-side integration boundary;
LocalStorage remains only an offline fallback and must not be treated as the production database.
