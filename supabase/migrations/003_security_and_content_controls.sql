-- Questions are only visible when their parent lesson is published.
-- The client currently uses the answer key for self-study scoring; never expose
-- draft or awaiting-review questions through the public API.
DROP POLICY IF EXISTS questions_public_read ON questions;
DROP POLICY IF EXISTS questions_published_read ON questions;

DROP VIEW IF EXISTS questions_public;
CREATE VIEW questions_public
AS
SELECT
  q.id,
  q.lesson_id,
  q.type,
  q.question_prompt_en,
  q.question_prompt_bn,
  CASE
    WHEN q.options IS NULL THEN NULL
    ELSE (
      SELECT jsonb_agg(option_value - 'isCorrect')
      FROM jsonb_array_elements(q.options) AS option_value
    )
  END AS options,
  CASE
    WHEN q.type = 'reorder-sentence' AND jsonb_typeof(q.accepted_answers) = 'array'
    THEN (
      SELECT jsonb_agg(token ORDER BY md5(token || q.id))
      FROM regexp_split_to_table(q.accepted_answers ->> 0, '\s+') AS token
    )
    ELSE NULL
  END AS public_tokens,
  NULL::jsonb AS accepted_answers,
  q.explanation_en,
  q.explanation_bn,
  q.difficulty,
  q.points,
  q.created_at
FROM questions q
WHERE EXISTS (
  SELECT 1
  FROM lessons l
  WHERE l.id = q.lesson_id
    AND l.status = 'published'
);

REVOKE SELECT ON TABLE questions FROM anon, authenticated;
GRANT SELECT ON TABLE questions_public TO anon, authenticated;

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  score_percent INTEGER NOT NULL CHECK (score_percent BETWEEN 0 AND 100),
  passed BOOLEAN NOT NULL,
  total_points INTEGER NOT NULL,
  earned_points INTEGER NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_attempt_id UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  is_correct BOOLEAN NOT NULL,
  earned_points INTEGER NOT NULL,
  max_points INTEGER NOT NULL
);

ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS learner_own_quiz_attempts ON quiz_attempts;
CREATE POLICY learner_own_quiz_attempts ON quiz_attempts
  FOR SELECT USING (user_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()));
DROP POLICY IF EXISTS learner_own_question_attempts ON question_attempts;
CREATE POLICY learner_own_question_attempts ON question_attempts
  FOR SELECT USING (
    quiz_attempt_id IN (
      SELECT id FROM quiz_attempts
      WHERE user_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid())
    )
  );

REVOKE INSERT, UPDATE, DELETE ON TABLE quiz_attempts, question_attempts FROM anon, authenticated;
GRANT SELECT ON TABLE quiz_attempts, question_attempts TO authenticated;
