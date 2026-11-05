-- FluentStep BD Database Schema & Migrations
-- Migration: 001_initial_schema.sql

-- Supabase exposes pgcrypto reliably for UUID generation.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles & Roles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'instructor', 'admin', 'superadmin')),
  target_level TEXT NOT NULL DEFAULT 'A1' CHECK (target_level IN ('Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  current_level TEXT NOT NULL DEFAULT 'Pre-A1' CHECK (current_level IN ('Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  goal TEXT NOT NULL DEFAULT 'ielts',
  daily_target_minutes INTEGER NOT NULL DEFAULT 20,
  streak_days INTEGER NOT NULL DEFAULT 0,
  interface_language TEXT NOT NULL DEFAULT 'bn' CHECK (interface_language IN ('bn', 'en')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Curriculum
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  tagline_bn TEXT NOT NULL,
  cefr_level_range TEXT NOT NULL,
  description_bn TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS modules (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  description_bn TEXT NOT NULL,
  cefr_level TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  description_bn TEXT NOT NULL,
  cefr_level TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  learning_objectives_bn JSONB NOT NULL DEFAULT '[]'::jsonb,
  prerequisites JSONB NOT NULL DEFAULT '[]'::jsonb,
  theory_bangla_markdown TEXT NOT NULL,
  grammar_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  vocabulary_spotlight JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'awaiting_review', 'published', 'archived')),
  content_hash TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Vocabulary
CREATE TABLE IF NOT EXISTS vocabulary_entries (
  id TEXT PRIMARY KEY,
  word TEXT NOT NULL UNIQUE,
  pronunciation_ipa TEXT NOT NULL,
  pronunciation_audio_url TEXT,
  part_of_speech TEXT NOT NULL,
  primary_meaning_bn TEXT NOT NULL,
  cefr_level TEXT NOT NULL,
  ielts_relevant BOOLEAN NOT NULL DEFAULT FALSE,
  senses JSONB NOT NULL DEFAULT '[]'::jsonb,
  verb_forms JSONB,
  word_family JSONB,
  synonyms JSONB NOT NULL DEFAULT '[]'::jsonb,
  antonyms JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_provenance TEXT NOT NULL DEFAULT 'FluentStep Curated Open Lexicon',
  hash_fingerprint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Exercises & Quizzes
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  lesson_id TEXT REFERENCES lessons(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('multiple-choice', 'fill-in-the-blank', 'reorder-sentence', 'listening-select')),
  question_prompt_en TEXT NOT NULL,
  question_prompt_bn TEXT NOT NULL,
  options JSONB,
  accepted_answers JSONB,
  explanation_en TEXT NOT NULL,
  explanation_bn TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'easy',
  points INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Learner State
CREATE TABLE IF NOT EXISTS lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  quiz_score_percent INTEGER,
  completed_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS srs_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('vocabulary', 'grammar_rule', 'sentence')),
  item_id TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  subtext TEXT NOT NULL,
  repetition_count INTEGER NOT NULL DEFAULT 0,
  ease_factor NUMERIC(4,3) NOT NULL DEFAULT 2.500,
  interval_days INTEGER NOT NULL DEFAULT 1,
  due_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_date TIMESTAMPTZ,
  lapses INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notebooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('vocabulary', 'sentence', 'grammar_note')),
  title TEXT NOT NULL,
  translation_bn TEXT NOT NULL,
  notes TEXT,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS speaking_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  prompt_id TEXT NOT NULL,
  prompt_title TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
  transcript TEXT,
  self_rating JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS ielts_mock_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  test_type TEXT NOT NULL CHECK (test_type IN ('academic', 'general')),
  listening_band NUMERIC(2,1) NOT NULL CHECK (listening_band BETWEEN 0 AND 9),
  reading_band NUMERIC(2,1) NOT NULL CHECK (reading_band BETWEEN 0 AND 9),
  writing_band NUMERIC(2,1) NOT NULL CHECK (writing_band BETWEEN 0 AND 9),
  speaking_band NUMERIC(2,1) NOT NULL CHECK (speaking_band BETWEEN 0 AND 9),
  overall_band NUMERIC(2,1) NOT NULL CHECK (overall_band BETWEEN 0 AND 9),
  notes TEXT
);

-- 6. AI Management & Jobs
CREATE TABLE IF NOT EXISTS ai_provider_configs (
  id TEXT PRIMARY KEY,
  provider_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  preferred_model TEXT NOT NULL,
  fallback_model TEXT,
  priority INTEGER NOT NULL DEFAULT 1,
  max_daily_requests INTEGER NOT NULL DEFAULT 1000,
  used_requests_today INTEGER NOT NULL DEFAULT 0,
  max_tokens_per_request INTEGER NOT NULL DEFAULT 2048,
  timeout_ms INTEGER NOT NULL DEFAULT 15000,
  health_state TEXT NOT NULL DEFAULT 'healthy' CHECK (health_state IN ('healthy', 'degraded', 'unconfigured', 'offline')),
  last_health_check TIMESTAMPTZ,
  last_error_message TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS generation_jobs (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  task_type TEXT NOT NULL,
  target_level TEXT NOT NULL,
  target_track TEXT NOT NULL,
  prompt_description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'validating', 'awaiting_review', 'completed', 'failed', 'skipped_duplicate')),
  provider_used TEXT,
  model_used TEXT,
  items_generated_count INTEGER NOT NULL DEFAULT 0,
  duplicates_skipped_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 7. Admin Audit Logs
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep profile metadata synchronized with Supabase Auth and maintain timestamps.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    auth_user_id, email, full_name, target_level, current_level, goal
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), 'FluentStep Learner'),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'target_level', ''), 'A1'),
    'Pre-A1',
    'daily_spoken'
  )
  ON CONFLICT (auth_user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_set_updated_at ON profiles;
CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS courses_set_updated_at ON courses;
DROP TRIGGER IF EXISTS lessons_set_updated_at ON lessons;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_lessons_course_module ON lessons(course_id, module_id);
CREATE INDEX IF NOT EXISTS idx_vocab_word ON vocabulary_entries(word);
CREATE INDEX IF NOT EXISTS idx_vocab_cefr ON vocabulary_entries(cefr_level);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vocab_fingerprint ON vocabulary_entries(hash_fingerprint);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lessons_content_hash ON lessons(content_hash);
CREATE UNIQUE INDEX IF NOT EXISTS idx_srs_user_item ON srs_cards(user_id, item_type, item_id);
CREATE INDEX IF NOT EXISTS idx_srs_due ON srs_cards(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_progress_user ON lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_speaking_user ON speaking_records(user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_ielts_attempts_user ON ielts_mock_attempts(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON generation_jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_idempotency ON generation_jobs(idempotency_key);

-- Row Level Security (RLS)
-- Helper runs with the definer's privileges so admin checks do not recurse through
-- the profiles policies. It only exposes a boolean to policy evaluation.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM profiles
    WHERE auth_user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
  );
$$;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE srs_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE notebooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE speaking_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ielts_mock_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Keep this migration safe to re-run in development and staging.
DO $$
DECLARE
  policy_row RECORD;
BEGIN
  FOR policy_row IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'profiles', 'lesson_progress', 'srs_cards', 'notebooks', 'speaking_records', 'ielts_mock_attempts',
        'courses', 'modules', 'lessons', 'vocabulary_entries', 'questions',
        'ai_provider_configs', 'generation_jobs', 'admin_audit_logs'
      )
  LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON %I.%I',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );
  END LOOP;
END $$;

-- Learners can read and update their own learner profile, but cannot change its role.
-- Admins can manage profiles. The explicit policies avoid FOR ALL role escalation.
CREATE POLICY profile_read_own_or_admin ON profiles
  FOR SELECT USING (auth_user_id = auth.uid() OR public.is_admin());

CREATE POLICY profile_insert_learner ON profiles
  FOR INSERT WITH CHECK (auth_user_id = auth.uid() AND role = 'learner');

CREATE POLICY profile_update_own_learner ON profiles
  FOR UPDATE
  USING (auth_user_id = auth.uid() AND role = 'learner')
  WITH CHECK (auth_user_id = auth.uid() AND role = 'learner');

CREATE POLICY profile_admin_manage ON profiles
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY learner_own_progress ON lesson_progress
  FOR ALL USING (user_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()));

CREATE POLICY learner_own_srs ON srs_cards
  FOR ALL USING (user_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()));

CREATE POLICY learner_own_notebook ON notebooks
  FOR ALL USING (user_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()));

CREATE POLICY learner_own_speaking_records ON speaking_records
  FOR ALL USING (user_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()));

CREATE POLICY learner_own_ielts_attempts ON ielts_mock_attempts
  FOR ALL USING (user_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()));

-- Canonical curriculum & vocabulary are readable by everyone
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY courses_public_read ON courses FOR SELECT USING (is_published = TRUE);

ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY modules_public_read ON modules FOR SELECT USING (TRUE);

ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY lessons_public_read ON lessons FOR SELECT USING (status = 'published');

ALTER TABLE vocabulary_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY vocab_public_read ON vocabulary_entries FOR SELECT USING (TRUE);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY questions_public_read ON questions FOR SELECT USING (TRUE);

CREATE POLICY courses_admin_manage ON courses
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY modules_admin_manage ON modules
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY lessons_admin_manage ON lessons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY vocab_admin_manage ON vocabulary_entries
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY questions_admin_manage ON questions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- AI configuration, generation jobs, and audit data are administrator-only.
ALTER TABLE ai_provider_configs ENABLE ROW LEVEL SECURITY;
CREATE POLICY ai_provider_admin_manage ON ai_provider_configs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE generation_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY generation_jobs_admin_manage ON generation_jobs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY audit_logs_admin_read ON admin_audit_logs
  FOR SELECT USING (public.is_admin());

CREATE POLICY audit_logs_admin_insert ON admin_audit_logs
  FOR INSERT WITH CHECK (public.is_admin());
