import { QuizQuestion } from '../types';

/**
 * Normalizes user textual input for fair and resilient language answer matching.
 * Handles casing, whitespace collapsing, and common terminal punctuation.
 */
export function normalizeAnswerText(text: string): string {
  if (!text) return '';
  return text
    .trim()
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()?]/g, '') // remove common punctuation
    .replace(/\s+/g, ' '); // collapse extra spaces
}

export function isAnswerMatching(userAnswer: string, acceptedVariants: string[]): boolean {
  const normalizedUser = normalizeAnswerText(userAnswer);
  if (!normalizedUser) return false;
  return acceptedVariants.some(variant => normalizeAnswerText(variant) === normalizedUser);
}

export interface QuestionSubmission {
  questionId: string;
  selectedOptionId?: string;
  textAnswer?: string;
  arrangedTokens?: string[];
}

export interface QuestionResult {
  questionId: string;
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  correctAnswerText: string;
  feedbackBn: string;
}

export interface QuizEvaluationResult {
  totalQuestions: number;
  correctCount: number;
  totalPoints: number;
  earnedPoints: number;
  scorePercent: number;
  isPassed: boolean;
  questionResults: QuestionResult[];
}

export function evaluateQuizSubmission(
  questions: QuizQuestion[],
  submissions: Record<string, QuestionSubmission>,
  passingPercentThreshold: number = 70
): QuizEvaluationResult {
  let totalPoints = 0;
  let earnedPoints = 0;
  let correctCount = 0;
  const questionResults: QuestionResult[] = [];

  for (const q of questions) {
    const sub = submissions[q.id];
    let isCorrect = false;
    let correctAnswerText = '';

    if (q.type === 'multiple-choice' || q.type === 'listening-select') {
      const correctOpt = q.options?.find(o => o.isCorrect);
      correctAnswerText = correctOpt ? correctOpt.textEn : '';
      if (sub && sub.selectedOptionId) {
        const chosen = q.options?.find(o => o.id === sub.selectedOptionId);
        if (chosen && chosen.isCorrect) {
          isCorrect = true;
        }
      }
    } else if (q.type === 'fill-in-the-blank') {
      const variants = q.acceptedAnswers || [];
      correctAnswerText = variants[0] || '';
      if (sub && sub.textAnswer) {
        isCorrect = isAnswerMatching(sub.textAnswer, variants);
      }
    } else if (q.type === 'reorder-sentence') {
      const variants = q.acceptedAnswers || [];
      correctAnswerText = variants[0] || '';
      if (sub && sub.arrangedTokens) {
        const sentence = sub.arrangedTokens.join(' ');
        isCorrect = isAnswerMatching(sentence, variants);
      }
    }

    const qPoints = q.points || 10;
    totalPoints += qPoints;
    const earned = isCorrect ? qPoints : 0;
    if (isCorrect) correctCount++;
    earnedPoints += earned;

    questionResults.push({
      questionId: q.id,
      isCorrect,
      earnedPoints: earned,
      maxPoints: qPoints,
      correctAnswerText,
      feedbackBn: q.explanationBn,
    });
  }

  const scorePercent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const isPassed = scorePercent >= passingPercentThreshold;

  return {
    totalQuestions: questions.length,
    correctCount,
    totalPoints,
    earnedPoints,
    scorePercent,
    isPassed,
    questionResults,
  };
}
