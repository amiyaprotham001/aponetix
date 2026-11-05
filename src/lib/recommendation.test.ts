import test from 'node:test';
import assert from 'node:assert/strict';
import { getRecommendedActivities } from './recommendation';
import { SrsCard, LessonContent, LessonProgress } from '../types';

test('recommendation: prioritizes due SRS reviews first', () => {
  const mockDueCards: SrsCard[] = [
    {
      id: 'c1',
      userId: 'u1',
      itemType: 'vocabulary',
      itemId: 'v1',
      titleEn: 'speak',
      titleBn: 'কথা বলা',
      subtext: '',
      repetitionCount: 1,
      easeFactor: 2.5,
      intervalDays: 1,
      dueDate: new Date().toISOString(),
      lapses: 0,
    },
  ];

  const recs = getRecommendedActivities({
    dueCards: mockDueCards,
    lessons: [],
    progressList: [],
    targetLevel: 'A1',
  });

  assert.ok(recs.length > 0);
  assert.equal(recs[0].type, 'due_srs_review');
  assert.equal(recs[0].priority, 1);
});

test('recommendation: finds next sequential uncompleted lesson', () => {
  const mockLessons: LessonContent[] = [
    {
      id: 'l1',
      courseId: 'c1',
      moduleId: 'm1',
      trackId: 'track-a-foundations',
      titleEn: 'Lesson 1',
      titleBn: 'লেসন ১',
      descriptionBn: '',
      cefrLevel: 'Pre-A1',
      orderIndex: 1,
      estimatedMinutes: 10,
      learningObjectivesBn: [],
      prerequisites: [],
      theoryBanglaMarkdown: '',
      grammarRules: [],
      vocabularySpotlight: [],
      exercises: { id: 'e1', title: '', instructionBn: '', questions: [] },
      version: 1,
      status: 'published',
      sourceProvenance: '',
      contentHash: 'h1',
      updatedAt: '',
    },
    {
      id: 'l2',
      courseId: 'c1',
      moduleId: 'm1',
      trackId: 'track-a-foundations',
      titleEn: 'Lesson 2',
      titleBn: 'লেসন ২',
      descriptionBn: '',
      cefrLevel: 'A1',
      orderIndex: 2,
      estimatedMinutes: 10,
      learningObjectivesBn: [],
      prerequisites: [],
      theoryBanglaMarkdown: '',
      grammarRules: [],
      vocabularySpotlight: [],
      exercises: { id: 'e2', title: '', instructionBn: '', questions: [] },
      version: 1,
      status: 'published',
      sourceProvenance: '',
      contentHash: 'h2',
      updatedAt: '',
    },
  ];

  const mockProgress: LessonProgress[] = [
    {
      userId: 'u1',
      lessonId: 'l1',
      status: 'completed',
      quizScorePercent: 100,
      lastAttemptAt: '',
    },
  ];

  const recs = getRecommendedActivities({
    dueCards: [],
    lessons: mockLessons,
    progressList: mockProgress,
    targetLevel: 'A1',
  });

  const nextLessonRec = recs.find(r => r.type === 'next_lesson');
  assert.ok(nextLessonRec);
  assert.equal(nextLessonRec?.targetId, 'l2');
});
