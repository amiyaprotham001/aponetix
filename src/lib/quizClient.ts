import { supabase } from './supabase';
import type { QuestionSubmission, QuizEvaluationResult } from './scoring';

export async function submitQuiz(
  lessonId: string,
  submissions: Record<string, QuestionSubmission>,
): Promise<QuizEvaluationResult> {
  if (!supabase) throw new Error('Supabase authentication is required to submit a quiz.');
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in before submitting a quiz.');
  const response = await fetch('/api/quiz/submit', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + token,
    },
    body: JSON.stringify({ lessonId, submissions }),
  });
  const payload = await response.json().catch(() => null) as QuizEvaluationResult | { error?: string } | null;
  if (!response.ok) {
    throw new Error(payload && 'error' in payload ? payload.error : `Quiz submission failed with HTTP ${response.status}.`);
  }
  if (!payload || !('scorePercent' in payload)) throw new Error('Quiz submission returned an invalid result.');
  return payload;
}
