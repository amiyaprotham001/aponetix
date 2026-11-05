import { INITIAL_LESSONS, INITIAL_TRACKS } from '../data/curriculumSeed';
import { INITIAL_VOCABULARY } from '../data/vocabSeed';
import { supabase } from './supabase';

export interface SeedSyncSummary {
  courses: number;
  modules: number;
  lessons: number;
  questions: number;
  vocabulary: number;
}

export async function syncSeedContent(): Promise<SeedSyncSummary> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const client = supabase;

  const courses = INITIAL_TRACKS.map(track => ({
    id: track.id,
    code: track.code,
    title_en: track.titleEn,
    title_bn: track.titleBn,
    tagline_bn: track.taglineBn,
    cefr_level_range: track.cefrLevelRange,
    description_bn: track.descriptionBn,
    is_published: true,
  }));

  const modules = INITIAL_TRACKS.flatMap(track =>
    track.modules.map(module => ({
      id: module.id,
      course_id: module.trackId,
      title_en: module.titleEn,
      title_bn: module.titleBn,
      description_bn: module.descriptionBn,
      cefr_level: module.cefrLevel,
      order_index: module.orderIndex,
    })),
  );

  const lessons = INITIAL_LESSONS.map(lesson => ({
    id: lesson.id,
    course_id: lesson.trackId,
    module_id: lesson.moduleId,
    title_en: lesson.titleEn,
    title_bn: lesson.titleBn,
    description_bn: lesson.descriptionBn,
    cefr_level: lesson.cefrLevel,
    order_index: lesson.orderIndex,
    estimated_minutes: lesson.estimatedMinutes,
    learning_objectives_bn: lesson.learningObjectivesBn,
    prerequisites: lesson.prerequisites,
    theory_bangla_markdown: lesson.theoryBanglaMarkdown,
    grammar_rules: lesson.grammarRules,
    vocabulary_spotlight: lesson.vocabularySpotlight,
    status: lesson.status,
    content_hash: lesson.contentHash,
    version: lesson.version,
  }));

  const questions = INITIAL_LESSONS.flatMap(lesson =>
    lesson.exercises.questions.map(question => ({
      id: question.id,
      lesson_id: lesson.id,
      type: question.type,
      question_prompt_en: question.questionPromptEn,
      question_prompt_bn: question.questionPromptBn,
      options: question.options ?? null,
      accepted_answers: question.acceptedAnswers ?? null,
      explanation_en: question.explanationEn,
      explanation_bn: question.explanationBn,
      difficulty: question.difficulty,
      points: question.points,
    })),
  );

  const vocabulary = INITIAL_VOCABULARY.map(entry => ({
    id: entry.id,
    word: entry.word,
    pronunciation_ipa: entry.pronunciationIpa,
    pronunciation_audio_url: entry.pronunciationAudioUrl ?? null,
    part_of_speech: entry.partOfSpeech,
    primary_meaning_bn: entry.primaryMeaningBn,
    cefr_level: entry.cefrLevel,
    ielts_relevant: entry.ieltsRelevant,
    senses: entry.senses,
    verb_forms: entry.verbForms ?? null,
    word_family: entry.wordFamily ?? null,
    synonyms: entry.synonyms,
    antonyms: entry.antonyms,
    source_provenance: entry.sourceProvenance,
    hash_fingerprint: entry.hashFingerprint,
    created_at: entry.createdAt,
  }));

  const operations = [
    ['courses', () => client.from('courses').upsert(courses)],
    ['modules', () => client.from('modules').upsert(modules)],
    ['lessons', () => client.from('lessons').upsert(lessons)],
    ['questions', () => client.from('questions').upsert(questions)],
    ['vocabulary_entries', () => client.from('vocabulary_entries').upsert(vocabulary)],
  ] as const;

  for (const [table, createOperation] of operations) {
    const operation = createOperation();
    const { error } = await operation;
    if (error) throw new Error(`Seed sync failed for ${table}: ${error.message}`);
  }

  return {
    courses: courses.length,
    modules: modules.length,
    lessons: lessons.length,
    questions: questions.length,
    vocabulary: vocabulary.length,
  };
}
