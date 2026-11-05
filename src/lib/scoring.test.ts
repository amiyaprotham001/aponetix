import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAnswerText, isAnswerMatching, evaluateQuizSubmission } from './scoring';
import { QuizQuestion } from '../types';

test('scoring: normalizeAnswerText removes punctuation and normalizes casing', () => {
  assert.equal(normalizeAnswerText('  She is learning English!  '), 'she is learning english');
  assert.equal(normalizeAnswerText('He doesn’t... wait?'), 'he doesn’t wait');
});

test('scoring: isAnswerMatching handles multiple acceptable variants', () => {
  const variants = ['I am a student', 'I’m a student', 'I am student'];
  assert.equal(isAnswerMatching('i am a student.', variants), true);
  assert.equal(isAnswerMatching('I’M A STUDENT', variants), true);
  assert.equal(isAnswerMatching('He is a student', variants), false);
});

test('scoring: evaluateQuizSubmission computes passing score correctly', () => {
  const mockQuestions: QuizQuestion[] = [
    {
      id: 'q1',
      type: 'multiple-choice',
      questionPromptEn: 'Choose the correct form of the verb "be":',
      questionPromptBn: '"I" এর সাথে "be" verb এর সঠিক রূপটি বেছে নিন:',
      options: [
        { id: 'opt1', textEn: 'am', isCorrect: true },
        { id: 'opt2', textEn: 'is', isCorrect: false },
        { id: 'opt3', textEn: 'are', isCorrect: false },
      ],
      explanationEn: 'Use "am" with the subject pronoun "I".',
      explanationBn: 'প্রথম ব্যক্তি একবচন "I" এর সাথে সর্বদা "am" বসে।',
      difficulty: 'easy',
      points: 10,
    },
    {
      id: 'q2',
      type: 'fill-in-the-blank',
      questionPromptEn: 'She ___ to school every day.',
      questionPromptBn: 'শূন্যস্থান পূরণ করুন:',
      acceptedAnswers: ['goes', 'walks'],
      explanationEn: 'Third-person singular present takes "-s" or "-es".',
      explanationBn: 'Third-person singular subject (She) এর পরে verb-এর সাথে "es" যুক্ত হয়ে "goes" হয়।',
      difficulty: 'easy',
      points: 10,
    },
  ];

  // 1 correct, 1 incorrect
  const submissions = {
    q1: { questionId: 'q1', selectedOptionId: 'opt1' },
    q2: { questionId: 'q2', textAnswer: 'go' },
  };

  const result = evaluateQuizSubmission(mockQuestions, submissions, 50);

  assert.equal(result.totalQuestions, 2);
  assert.equal(result.correctCount, 1);
  assert.equal(result.totalPoints, 20);
  assert.equal(result.earnedPoints, 10);
  assert.equal(result.scorePercent, 50);
  assert.equal(result.isPassed, true);
});
