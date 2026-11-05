import { CourseTrack, LessonContent, LessonProgress, SrsCard } from '../types';

export interface LearningRecommendation {
  id: string;
  type: 'due_srs_review' | 'next_lesson' | 'weak_topic_revisit' | 'ielts_mock';
  titleEn: string;
  titleBn: string;
  reasonBn: string;
  priority: number; // 1 = highest
  targetTab: string;
  targetId?: string;
}

/**
 * Deterministic Recommendation Engine (Section 21 of Master Build Prompt)
 * Generates transparent pedagogical recommendations based on:
 * 1. Due review items (SRS)
 * 2. Prerequisite lessons needed
 * 3. Next lesson in current course
 * 4. IELTS / Goal practice
 */
export function getRecommendedActivities(params: {
  dueCards: SrsCard[];
  lessons: LessonContent[];
  progressList: LessonProgress[];
  targetLevel: string;
  currentLevel?: string;
  goal?: string;
}): LearningRecommendation[] {
  const recommendations: LearningRecommendation[] = [];

  // Priority 1: Due SRS review cards
  if (params.dueCards.length > 0) {
    recommendations.push({
      id: 'rec-srs',
      type: 'due_srs_review',
      titleEn: `Review ${params.dueCards.length} Due Flashcards`,
      titleBn: `আজকের ${params.dueCards.length}টি পেন্ডিং ফ্ল্যাশকার্ড রিভিশন করুন`,
      reasonBn: 'স্মৃতিতে স্থায়ী করতে SM-2 অ্যালগরিদম অনুসারে আজই রিভিশন দেওয়া জরুরি।',
      priority: 1,
      targetTab: 'srs',
    });
  }

  // Priority 2: Next sequential incomplete lesson
  const completedLessonIds = new Set(
    params.progressList.filter(p => p.status === 'completed').map(p => p.lessonId)
  );

  const levelOrder = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const currentLevelIndex = levelOrder.indexOf(params.currentLevel ?? 'Pre-A1');
  const targetLevelIndex = levelOrder.indexOf(params.targetLevel);
  const nextLesson = params.lessons
    .filter(l => l.status === 'published')
    .filter(l => !completedLessonIds.has(l.id))
    .filter(l => {
      const lessonIndex = levelOrder.indexOf(l.cefrLevel);
      return lessonIndex <= Math.max(currentLevelIndex, targetLevelIndex);
    })
    .sort((a, b) => a.orderIndex - b.orderIndex)[0];
  if (nextLesson) {
    recommendations.push({
      id: `rec-next-${nextLesson.id}`,
      type: 'next_lesson',
      titleEn: `Continue Learning: ${nextLesson.titleEn}`,
      titleBn: `পরবর্তী পাঠ: ${nextLesson.titleBn}`,
      reasonBn: `আপনার বর্তমান লেভেল (${nextLesson.cefrLevel}) এর ধারাবাহিক পাঠ।`,
      priority: 2,
      targetTab: 'courses',
      targetId: nextLesson.id,
    });
  }

  // Priority 3: Revisit lessons with quiz scores < 80%
  const lowScoreProgress = params.progressList.find(
    p => p.status === 'completed' && (p.quizScorePercent || 0) < 80
  );
  if (lowScoreProgress) {
    const weakLesson = params.lessons.find(l => l.id === lowScoreProgress.lessonId);
    if (weakLesson) {
      recommendations.push({
        id: `rec-weak-${weakLesson.id}`,
        type: 'weak_topic_revisit',
        titleEn: `Strengthen Weak Topic: ${weakLesson.titleEn}`,
        titleBn: `দুর্বল অংশ পুনর্বিবেচনা: ${weakLesson.titleBn}`,
        reasonBn: `পূর্ববর্তী কুইজ স্কোর ছিল ${lowScoreProgress.quizScorePercent}%। আরেকটু প্র্যাকটিস দরকার।`,
        priority: 3,
        targetTab: 'courses',
        targetId: weakLesson.id,
      });
    }
  }

  // Priority 4: IELTS Practice module
  if (params.goal === 'ielts') {
    recommendations.push({
      id: 'rec-ielts-practice',
      type: 'ielts_mock',
      titleEn: 'Practice IELTS Speaking Part 2 Timer',
      titleBn: 'আইইএলটিএস স্পিকিং পার্ট ২ টাইমার প্র্যাকটিস',
      reasonBn: 'ব্যান্ড ৭+ অর্জনের জন্য ১ মিনিট প্রস্তুতি ও ২ মিনিট কথা বলার নিয়মিত চর্চা আবশ্যক।',
      priority: 4,
      targetTab: 'ielts',
    });
  }

  return recommendations.sort((a, b) => a.priority - b.priority);
}
