import { supabase } from './supabase';
import type {
  AdminAuditLog,
  AiProviderConfig,
  ContentGenerationJob,
  CourseModule,
  CourseTrack,
  IeltsMockAttempt,
  LessonContent,
  LessonProgress,
  NotebookItem,
  QuizQuestion,
  SrsCard,
  SpeakingRecord,
  SiteSettings,
  VocabularyEntry,
} from '../types';

export interface RepositoryError {
  code: string;
  message: string;
  cause?: Error;
}

export type RepositoryResult<T> =
  | { data: T; error: null }
  | { data: null; error: RepositoryError };

type RecordValue = Record<string, unknown>;

const ok = <T>(data: T): RepositoryResult<T> => ({ data, error: null });
const fail = <T>(message: string, code = 'repository_error', cause?: Error): RepositoryResult<T> => ({
  data: null,
  error: { code, message, cause },
});

export interface AdminUserRecord {
  id: string;
  authUserId: string;
  email: string;
  fullName: string;
  role: 'learner' | 'instructor' | 'admin' | 'superadmin';
  targetLevel: string;
  currentLevel: string;
  createdAt: string;
}

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const stringValue = (value: unknown, field: string): string => {
  if (typeof value !== 'string') throw new Error(`Invalid ${field}`);
  return value;
};
const numberValue = (value: unknown, field: string): number => {
  if (typeof value !== 'number') throw new Error(`Invalid ${field}`);
  return value;
};
const booleanValue = (value: unknown, field: string): boolean => {
  if (typeof value !== 'boolean') throw new Error(`Invalid ${field}`);
  return value;
};
const arrayValue = <T>(value: unknown, field: string): T[] => {
  if (!Array.isArray(value)) throw new Error(`Invalid ${field}`);
  return value as T[];
};
const optionalString = (value: unknown): string | undefined =>
  value === null || value === undefined ? undefined : stringValue(value, 'optional string');

function mapRow<T>(value: unknown, mapper: (row: RecordValue) => T): T {
  if (!isRecord(value)) throw new Error('Supabase returned an invalid row');
  return mapper(value);
}

function mapRows<T>(value: unknown, mapper: (row: RecordValue) => T): T[] {
  if (!Array.isArray(value)) throw new Error('Supabase returned an invalid row list');
  return value.map(row => mapRow(row, mapper));
}

function resultFrom<T>(operation: () => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<RepositoryResult<T>> {
  return Promise.resolve(operation())
    .then(response => {
      if (response.error) return fail<T>(response.error.message, response.error.code);
      return ok(response.data as T);
    })
    .catch((error: unknown) => fail<T>(
      error instanceof Error ? error.message : 'Supabase request failed',
      'supabase_request_failed',
      error instanceof Error ? error : undefined,
    ));
}

function unavailable<T>(): RepositoryResult<T> {
  return fail('Supabase is not configured.', 'supabase_not_configured');
}

const mapVocabulary = (row: RecordValue): VocabularyEntry => ({
  id: stringValue(row.id, 'id'),
  word: stringValue(row.word, 'word'),
  pronunciationIpa: stringValue(row.pronunciation_ipa, 'pronunciation_ipa'),
  pronunciationAudioUrl: optionalString(row.pronunciation_audio_url),
  partOfSpeech: stringValue(row.part_of_speech, 'part_of_speech') as VocabularyEntry['partOfSpeech'],
  primaryMeaningBn: stringValue(row.primary_meaning_bn, 'primary_meaning_bn'),
  cefrLevel: stringValue(row.cefr_level, 'cefr_level') as VocabularyEntry['cefrLevel'],
  ieltsRelevant: booleanValue(row.ielts_relevant, 'ielts_relevant'),
  senses: arrayValue(row.senses, 'senses'),
  verbForms: isRecord(row.verb_forms) ? row.verb_forms as unknown as VocabularyEntry['verbForms'] : undefined,
  wordFamily: isRecord(row.word_family) ? row.word_family as VocabularyEntry['wordFamily'] : undefined,
  synonyms: arrayValue<string>(row.synonyms, 'synonyms'),
  antonyms: arrayValue<string>(row.antonyms, 'antonyms'),
  sourceProvenance: stringValue(row.source_provenance, 'source_provenance'),
  hashFingerprint: stringValue(row.hash_fingerprint, 'hash_fingerprint'),
  createdAt: stringValue(row.created_at, 'created_at'),
});

const mapProvider = (row: RecordValue): AiProviderConfig => ({
  id: stringValue(row.id, 'id'),
  providerKey: stringValue(row.provider_key, 'provider_key') as AiProviderConfig['providerKey'],
  name: stringValue(row.name, 'name'),
  enabled: booleanValue(row.enabled, 'enabled'),
  preferredModel: stringValue(row.preferred_model, 'preferred_model'),
  fallbackModel: optionalString(row.fallback_model),
  priority: numberValue(row.priority, 'priority'),
  maxDailyRequests: numberValue(row.max_daily_requests, 'max_daily_requests'),
  usedRequestsToday: numberValue(row.used_requests_today, 'used_requests_today'),
  maxTokensPerRequest: numberValue(row.max_tokens_per_request, 'max_tokens_per_request'),
  timeoutMs: numberValue(row.timeout_ms, 'timeout_ms'),
  healthState: stringValue(row.health_state, 'health_state') as AiProviderConfig['healthState'],
  lastHealthCheck: optionalString(row.last_health_check),
  lastErrorMessage: optionalString(row.last_error_message),
});

const mapQuestion = (row: RecordValue): QuizQuestion => ({
  id: stringValue(row.id, 'id'),
  type: stringValue(row.type, 'type') as QuizQuestion['type'],
  questionPromptEn: stringValue(row.question_prompt_en, 'question_prompt_en'),
  questionPromptBn: stringValue(row.question_prompt_bn, 'question_prompt_bn'),
  options: Array.isArray(row.options)
    ? row.options.map(option => {
      if (!isRecord(option)) return option;
      const { isCorrect: _isCorrect, ...publicOption } = option;
      return publicOption;
    })
    : undefined,
  publicTokens: Array.isArray(row.public_tokens) ? row.public_tokens as string[] : undefined,
  acceptedAnswers: undefined,
  explanationEn: stringValue(row.explanation_en, 'explanation_en'),
  explanationBn: stringValue(row.explanation_bn, 'explanation_bn'),
  difficulty: stringValue(row.difficulty, 'difficulty') as QuizQuestion['difficulty'],
  points: numberValue(row.points, 'points'),
});

const mapLesson = (row: RecordValue, questions: QuizQuestion[] = []): LessonContent => ({
  id: stringValue(row.id, 'id'),
  courseId: stringValue(row.course_id, 'course_id'),
  moduleId: stringValue(row.module_id, 'module_id'),
  trackId: stringValue(row.course_id, 'course_id') as LessonContent['trackId'],
  titleEn: stringValue(row.title_en, 'title_en'),
  titleBn: stringValue(row.title_bn, 'title_bn'),
  descriptionBn: stringValue(row.description_bn, 'description_bn'),
  cefrLevel: stringValue(row.cefr_level, 'cefr_level') as LessonContent['cefrLevel'],
  orderIndex: numberValue(row.order_index, 'order_index'),
  estimatedMinutes: numberValue(row.estimated_minutes, 'estimated_minutes'),
  learningObjectivesBn: arrayValue<string>(row.learning_objectives_bn, 'learning_objectives_bn'),
  prerequisites: arrayValue<string>(row.prerequisites, 'prerequisites'),
  theoryBanglaMarkdown: stringValue(row.theory_bangla_markdown, 'theory_bangla_markdown'),
  vocabularySpotlight: arrayValue<string>(row.vocabulary_spotlight, 'vocabulary_spotlight'),
  grammarRules: arrayValue(row.grammar_rules, 'grammar_rules'),
  exercises: { id: `${row.id}-exercises`, title: stringValue(row.title_en, 'title_en'), instructionBn: stringValue(row.description_bn, 'description_bn'), questions },
  version: numberValue(row.version, 'version'),
  status: stringValue(row.status, 'status') as LessonContent['status'],
  sourceProvenance: 'Supabase',
  contentHash: stringValue(row.content_hash, 'content_hash'),
  updatedAt: stringValue(row.updated_at, 'updated_at'),
});

const mapProgress = (row: RecordValue): LessonProgress => ({
  userId: stringValue(row.user_id, 'user_id'),
  lessonId: stringValue(row.lesson_id, 'lesson_id'),
  status: stringValue(row.status, 'status') as LessonProgress['status'],
  quizScorePercent: row.quiz_score_percent === null ? undefined : numberValue(row.quiz_score_percent, 'quiz_score_percent'),
  completedAt: optionalString(row.completed_at),
  lastAttemptAt: stringValue(row.last_attempt_at, 'last_attempt_at'),
});

const mapSrs = (row: RecordValue): SrsCard => ({
  id: stringValue(row.id, 'id'), userId: stringValue(row.user_id, 'user_id'),
  itemType: stringValue(row.item_type, 'item_type') as SrsCard['itemType'], itemId: stringValue(row.item_id, 'item_id'),
  titleEn: stringValue(row.title_en, 'title_en'), titleBn: stringValue(row.title_bn, 'title_bn'), subtext: stringValue(row.subtext, 'subtext'),
  repetitionCount: numberValue(row.repetition_count, 'repetition_count'), easeFactor: numberValue(row.ease_factor, 'ease_factor'),
  intervalDays: numberValue(row.interval_days, 'interval_days'), dueDate: stringValue(row.due_date, 'due_date'),
  lastReviewedDate: optionalString(row.last_reviewed_date), lapses: numberValue(row.lapses, 'lapses'),
});

const mapNotebook = (row: RecordValue): NotebookItem => ({
  id: stringValue(row.id, 'id'), userId: stringValue(row.user_id, 'user_id'),
  entryType: stringValue(row.entry_type, 'entry_type') as NotebookItem['entryType'], title: stringValue(row.title, 'title'),
  translationBn: stringValue(row.translation_bn, 'translation_bn'), notes: optionalString(row.notes),
  tags: arrayValue<string>(row.tags, 'tags'), savedAt: stringValue(row.saved_at, 'saved_at'),
});

const mapSpeaking = (row: RecordValue): SpeakingRecord => ({
  id: stringValue(row.id, 'id'), userId: stringValue(row.user_id, 'user_id'), promptId: stringValue(row.prompt_id, 'prompt_id'),
  promptTitle: stringValue(row.prompt_title, 'prompt_title'), recordedAt: stringValue(row.recorded_at, 'recorded_at'),
  durationSeconds: numberValue(row.duration_seconds, 'duration_seconds'), transcript: optionalString(row.transcript),
  selfRating: (isRecord(row.self_rating) ? row.self_rating : {}) as SpeakingRecord['selfRating'], notes: optionalString(row.notes),
});

const mapIelts = (row: RecordValue): IeltsMockAttempt => ({
  id: stringValue(row.id, 'id'), userId: stringValue(row.user_id, 'user_id'), date: stringValue(row.date, 'date'),
  testType: stringValue(row.test_type, 'test_type') as IeltsMockAttempt['testType'],
  listeningBand: numberValue(row.listening_band, 'listening_band'), readingBand: numberValue(row.reading_band, 'reading_band'),
  writingBand: numberValue(row.writing_band, 'writing_band'), speakingBand: numberValue(row.speaking_band, 'speaking_band'),
  overallBand: numberValue(row.overall_band, 'overall_band'), notes: optionalString(row.notes),
});

const mapJob = (row: RecordValue): ContentGenerationJob => ({
  id: stringValue(row.id, 'id'), idempotencyKey: stringValue(row.idempotency_key, 'idempotency_key'),
  taskType: stringValue(row.task_type, 'task_type') as ContentGenerationJob['taskType'],
  targetLevel: stringValue(row.target_level, 'target_level') as ContentGenerationJob['targetLevel'],
  targetTrack: stringValue(row.target_track, 'target_track') as ContentGenerationJob['targetTrack'],
  promptDescription: stringValue(row.prompt_description, 'prompt_description'),
  status: stringValue(row.status, 'status') as ContentGenerationJob['status'],
  providerUsed: optionalString(row.provider_used), modelUsed: optionalString(row.model_used),
  itemsGeneratedCount: numberValue(row.items_generated_count, 'items_generated_count'),
  duplicatesSkippedCount: numberValue(row.duplicates_skipped_count, 'duplicates_skipped_count'),
  errorMessage: optionalString(row.error_message), createdAt: stringValue(row.created_at, 'created_at'), completedAt: optionalString(row.completed_at),
});

const mapAudit = (row: RecordValue): AdminAuditLog => ({
  id: stringValue(row.id, 'id'), userId: stringValue(row.user_id, 'user_id'), userEmail: stringValue(row.user_email, 'user_email'),
  action: stringValue(row.action, 'action'), targetType: stringValue(row.target_type, 'target_type'), targetId: stringValue(row.target_id, 'target_id'),
  details: stringValue(row.details, 'details'), timestamp: stringValue(row.timestamp, 'timestamp'),
});

export class SupabaseRepository {
  private async adminFetch(path: string, init?: RequestInit): Promise<RepositoryResult<unknown>> {
    if (!supabase) return unavailable();
    const { data, error } = await supabase.auth.getSession();
    if (error) return fail(error.message, 'auth_error', error);
    const token = data.session?.access_token;
    if (!token) return fail('Administrator session is required.', 'auth_required');
    const response = await fetch(path, {
      ...init,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...(init?.headers ?? {}) },
    });
    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!response.ok) return fail(typeof payload?.error === 'string' ? payload.error : `Admin request failed with HTTP ${response.status}.`, `http_${response.status}`);
    return ok(payload);
  }

  async listAdminUsers(): Promise<RepositoryResult<AdminUserRecord[]>> {
    const result = await this.adminFetch('/api/admin/users');
    if (result.error) return result;
    const users = Array.isArray((result.data as { users?: unknown[] }).users) ? (result.data as { users: Record<string, unknown>[] }).users : [];
    return ok(users.map(row => ({
      id: String(row.id),
      authUserId: String(row.auth_user_id),
      email: String(row.email),
      fullName: String(row.full_name),
      role: row.role as AdminUserRecord['role'],
      targetLevel: String(row.target_level),
      currentLevel: String(row.current_level),
      createdAt: String(row.created_at),
    })));
  }

  async updateAdminUserRole(profileId: string, role: AdminUserRecord['role']): Promise<RepositoryResult<AdminUserRecord>> {
    const result = await this.adminFetch(`/api/admin/users/${encodeURIComponent(profileId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (result.error) return result;
    const row = (result.data as { user?: Record<string, unknown> }).user;
    if (!row) return fail('Admin user response was invalid.');
    return ok({
      id: String(row.id),
      authUserId: String(row.auth_user_id),
      email: String(row.email),
      fullName: String(row.full_name),
      role: row.role as AdminUserRecord['role'],
      targetLevel: String(row.target_level),
      currentLevel: String(row.current_level),
      createdAt: String(row.created_at),
    });
  }
  async getPublishedCurriculum(): Promise<RepositoryResult<{ tracks: CourseTrack[]; modules: CourseModule[]; lessons: LessonContent[] }>> {
    if (!supabase) return unavailable();
    const [courses, modules, lessons, questions] = await Promise.all([
      supabase!.from('courses').select('*').eq('is_published', true).order('id'),
      supabase!.from('modules').select('*').order('order_index'),
      supabase!.from('lessons').select('*').eq('status', 'published').order('order_index'),
      supabase!.from('questions_public').select('*'),
    ]);
    if (courses.error) return fail(courses.error.message, courses.error.code);
    if (modules.error) return fail(modules.error.message, modules.error.code);
    if (lessons.error) return fail(lessons.error.message, lessons.error.code);
    if (questions.error) return fail(questions.error.message, questions.error.code);
    try {
      const mappedModules = mapRows<CourseModule>(modules.data, row => ({
        id: stringValue(row.id, 'id'), trackId: stringValue(row.course_id, 'course_id') as CourseModule['trackId'],
        titleEn: stringValue(row.title_en, 'title_en'), titleBn: stringValue(row.title_bn, 'title_bn'),
        descriptionBn: stringValue(row.description_bn, 'description_bn'), cefrLevel: stringValue(row.cefr_level, 'cefr_level') as CourseModule['cefrLevel'],
        orderIndex: numberValue(row.order_index, 'order_index'), lessonIds: [],
      }));
      const tracks = mapRows<CourseTrack>(courses.data, row => ({
        id: stringValue(row.id, 'id') as CourseTrack['id'], code: stringValue(row.code, 'code'), titleEn: stringValue(row.title_en, 'title_en'),
        titleBn: stringValue(row.title_bn, 'title_bn'), taglineBn: stringValue(row.tagline_bn, 'tagline_bn'),
        cefrLevelRange: stringValue(row.cefr_level_range, 'cefr_level_range'), descriptionBn: stringValue(row.description_bn, 'description_bn'),
        modules: mappedModules.filter(module => module.trackId === row.id),
      }));
      const mappedQuestions = mapRows(questions.data, row => ({
        lessonId: optionalString(row.lesson_id),
        question: mapQuestion(row),
      }));
      return ok({
        tracks,
        modules: mappedModules,
        lessons: mapRows(lessons.data, row => mapLesson(
          row,
          mappedQuestions
            .filter(question => question.lessonId === row.id)
            .map(question => question.question),
        )),
      });
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Invalid curriculum data', 'invalid_response');
    }
  }

  async getPublishedVocabulary(): Promise<RepositoryResult<VocabularyEntry[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('vocabulary_entries').select('*').order('word')).then(response => {
      if (response.error) return response;
      try { return ok(mapRows(response.data, mapVocabulary)); } catch (error) {
        return fail(error instanceof Error ? error.message : 'Invalid vocabulary data', 'invalid_response');
      }
    });
  }

  async saveVocabularyEntry(entry: VocabularyEntry): Promise<RepositoryResult<VocabularyEntry>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('vocabulary_entries').upsert({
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
    }, { onConflict: 'id' }).select().single()).then(response =>
      response.error ? response : ok(mapRow(response.data, mapVocabulary)),
    );
  }

  async saveLesson(lesson: LessonContent): Promise<RepositoryResult<LessonContent>> {
        if (!supabase) return unavailable();
        const lessonResponse = await resultFrom(() => supabase!.from('lessons').upsert({
          id: lesson.id,
          course_id: lesson.courseId,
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
        }).select().single());
        if (lessonResponse.error) return lessonResponse;

        const questionRows = lesson.exercises.questions.map(question => ({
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
        }));
        const questionsResponse = await resultFrom(() => supabase!.from('questions').upsert(questionRows));
        if (questionsResponse.error) return fail(questionsResponse.error.message, questionsResponse.error.code);
        return ok(lesson);
  }

  async updateLessonStatus(id: string, status: LessonContent['status']): Promise<RepositoryResult<LessonContent>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('lessons').update({ status }).eq('id', id).select().single())
      .then(response => response.error ? response : ok(mapRow(response.data, row => mapLesson(row))));
  }

  async getLessonProgress(userId: string): Promise<RepositoryResult<LessonProgress[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('lesson_progress').select('*').eq('user_id', userId)).then(response => response.error ? response : ok(mapRows(response.data, mapProgress)));
  }
  async saveLessonProgress(progress: LessonProgress): Promise<RepositoryResult<LessonProgress>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('lesson_progress').upsert({
      user_id: progress.userId, lesson_id: progress.lessonId, status: progress.status,
      quiz_score_percent: progress.quizScorePercent ?? null, completed_at: progress.completedAt ?? null, last_attempt_at: progress.lastAttemptAt,
    }, { onConflict: 'user_id,lesson_id' }).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapProgress)));
  }

  async getSrsCards(userId: string): Promise<RepositoryResult<SrsCard[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('srs_cards').select('*').eq('user_id', userId).order('due_date')).then(response => response.error ? response : ok(mapRows(response.data, mapSrs)));
  }
  async saveSrsCard(card: SrsCard): Promise<RepositoryResult<SrsCard>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('srs_cards').upsert({
      user_id: card.userId, item_type: card.itemType, item_id: card.itemId, title_en: card.titleEn, title_bn: card.titleBn,
      subtext: card.subtext, repetition_count: card.repetitionCount, ease_factor: card.easeFactor, interval_days: card.intervalDays,
      due_date: card.dueDate, last_reviewed_date: card.lastReviewedDate ?? null, lapses: card.lapses,
    }, { onConflict: 'user_id,item_type,item_id' }).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapSrs)));
  }

  async listNotebook(userId: string): Promise<RepositoryResult<NotebookItem[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('notebooks').select('*').eq('user_id', userId).order('saved_at', { ascending: false })).then(response => response.error ? response : ok(mapRows(response.data, mapNotebook)));
  }
  async createNotebookItem(item: Omit<NotebookItem, 'savedAt'>): Promise<RepositoryResult<NotebookItem>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('notebooks').insert({ id: item.id, user_id: item.userId, entry_type: item.entryType, title: item.title, translation_bn: item.translationBn, notes: item.notes ?? null, tags: item.tags }).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapNotebook)));
  }
  async updateNotebookItem(id: string, updates: Partial<Pick<NotebookItem, 'title' | 'translationBn' | 'notes' | 'tags'>>): Promise<RepositoryResult<NotebookItem>> {
    if (!supabase) return unavailable();
    const payload = { title: updates.title, translation_bn: updates.translationBn, notes: updates.notes, tags: updates.tags };
    return resultFrom(() => supabase!.from('notebooks').update(payload).eq('id', id).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapNotebook)));
  }
  async deleteNotebookItem(id: string): Promise<RepositoryResult<void>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('notebooks').delete().eq('id', id)).then(response => response.error ? response : ok(undefined));
  }

  async listSpeakingRecords(userId: string): Promise<RepositoryResult<SpeakingRecord[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('speaking_records').select('*').eq('user_id', userId).order('recorded_at', { ascending: false })).then(response => response.error ? response : ok(mapRows(response.data, mapSpeaking)));
  }
  async createSpeakingRecord(record: SpeakingRecord): Promise<RepositoryResult<SpeakingRecord>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('speaking_records').insert({ id: record.id, user_id: record.userId, prompt_id: record.promptId, prompt_title: record.promptTitle, recorded_at: record.recordedAt, duration_seconds: record.durationSeconds, transcript: record.transcript ?? null, self_rating: record.selfRating, notes: record.notes ?? null }).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapSpeaking)));
  }
  async deleteSpeakingRecord(id: string): Promise<RepositoryResult<void>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('speaking_records').delete().eq('id', id)).then(response => response.error ? response : ok(undefined));
  }

  async listIeltsAttempts(userId: string): Promise<RepositoryResult<IeltsMockAttempt[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('ielts_mock_attempts').select('*').eq('user_id', userId).order('date', { ascending: false })).then(response => response.error ? response : ok(mapRows(response.data, mapIelts)));
  }
  async createIeltsAttempt(attempt: IeltsMockAttempt): Promise<RepositoryResult<IeltsMockAttempt>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('ielts_mock_attempts').insert({ id: attempt.id, user_id: attempt.userId, date: attempt.date, test_type: attempt.testType, listening_band: attempt.listeningBand, reading_band: attempt.readingBand, writing_band: attempt.writingBand, speaking_band: attempt.speakingBand, overall_band: attempt.overallBand, notes: attempt.notes ?? null }).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapIelts)));
  }

  async createGenerationJob(job: ContentGenerationJob): Promise<RepositoryResult<ContentGenerationJob>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('generation_jobs').insert({ id: job.id, idempotency_key: job.idempotencyKey, task_type: job.taskType, target_level: job.targetLevel, target_track: job.targetTrack, prompt_description: job.promptDescription, status: job.status, provider_used: job.providerUsed ?? null, model_used: job.modelUsed ?? null, items_generated_count: job.itemsGeneratedCount, duplicates_skipped_count: job.duplicatesSkippedCount, error_message: job.errorMessage ?? null, created_at: job.createdAt, completed_at: job.completedAt ?? null }).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapJob)));
  }
  async listGenerationJobs(): Promise<RepositoryResult<ContentGenerationJob[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('generation_jobs').select('*').order('created_at', { ascending: false }).limit(100))
      .then(response => response.error ? response : ok(mapRows(response.data, mapJob)));
  }
  async updateGenerationJob(id: string, updates: Partial<ContentGenerationJob>): Promise<RepositoryResult<ContentGenerationJob>> {
    if (!supabase) return unavailable();
    const payload: Record<string, unknown> = {};
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.providerUsed !== undefined) payload.provider_used = updates.providerUsed;
    if (updates.modelUsed !== undefined) payload.model_used = updates.modelUsed;
    if (updates.itemsGeneratedCount !== undefined) payload.items_generated_count = updates.itemsGeneratedCount;
    if (updates.duplicatesSkippedCount !== undefined) payload.duplicates_skipped_count = updates.duplicatesSkippedCount;
    if (updates.errorMessage !== undefined) payload.error_message = updates.errorMessage;
    if (updates.completedAt !== undefined) payload.completed_at = updates.completedAt;
    return resultFrom(() => supabase!.from('generation_jobs').update(payload).eq('id', id).select().single()).then(response => response.error ? response : ok(mapRow(response.data, mapJob)));
  }

  async appendAuditLog(log: Omit<AdminAuditLog, 'id' | 'timestamp'>): Promise<RepositoryResult<AdminAuditLog>> {
    if (!supabase) return unavailable();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) return fail(sessionError.message, sessionError.name || 'auth_error', sessionError);
    const token = sessionData.session?.access_token;
    if (!token) return fail('Administrator session is required to write audit logs.', 'auth_required');
    const response = await fetch('/api/admin/audit', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        action: log.action,
        targetType: log.targetType,
        targetId: log.targetId,
        details: log.details,
      }),
    });
    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!response.ok) return fail(typeof payload?.error === 'string' ? payload.error : `Audit log request failed with HTTP ${response.status}.`, `http_${response.status}`);
    return ok(mapRow(payload, mapAudit));
  }
  async listAuditLogs(): Promise<RepositoryResult<AdminAuditLog[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('admin_audit_logs').select('*').order('timestamp', { ascending: false })).then(response => response.error ? response : ok(mapRows(response.data, mapAudit)));
  }

  async upsertAiProvider(provider: AiProviderConfig): Promise<RepositoryResult<AiProviderConfig>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('ai_provider_configs').upsert({
      id: provider.id,
      provider_key: provider.providerKey,
      name: provider.name,
      enabled: provider.enabled,
      preferred_model: provider.preferredModel,
      fallback_model: provider.fallbackModel ?? null,
      priority: provider.priority,
      max_daily_requests: provider.maxDailyRequests,
      used_requests_today: provider.usedRequestsToday,
      max_tokens_per_request: provider.maxTokensPerRequest,
      timeout_ms: provider.timeoutMs,
      health_state: provider.healthState,
      last_health_check: provider.lastHealthCheck ?? null,
      last_error_message: provider.lastErrorMessage ?? null,
    }, { onConflict: 'provider_key' }).select().single()).then(response => {
      if (response.error) return response;
      return ok(provider);
    });
  }

  async listAiProviders(): Promise<RepositoryResult<AiProviderConfig[]>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('ai_provider_configs').select('*').order('priority')).then(response =>
      response.error ? response : ok(mapRows(response.data, mapProvider)),
    );
  }

  async upsertSiteSettings(settings: SiteSettings): Promise<RepositoryResult<SiteSettings>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('site_settings').upsert({
      id: 'global',
      site_title: settings.siteTitle,
      tagline_bn: settings.taglineBn,
      maintenance_mode: settings.maintenanceMode,
      ai_generation_paused: settings.aiGenerationPaused,
      default_interface_lang: settings.defaultInterfaceLang,
      allow_registration: settings.allowRegistration,
      active_ai_provider: settings.activeAiProvider,
    }, { onConflict: 'id' }).select().single()).then(response => {
      if (response.error) return response;
      return ok(settings);
    });
  }

  async getSiteSettings(): Promise<RepositoryResult<SiteSettings | null>> {
    if (!supabase) return unavailable();
    return resultFrom(() => supabase!.from('site_settings').select('*').eq('id', 'global').maybeSingle()).then(response => {
      if (response.error) return response;
      if (!response.data) return ok(null);
      const row = mapRow(response.data, value => value);
      return ok({
        siteTitle: stringValue(row.site_title, 'site_title'),
        taglineBn: stringValue(row.tagline_bn, 'tagline_bn'),
        maintenanceMode: booleanValue(row.maintenance_mode, 'maintenance_mode'),
        aiGenerationPaused: booleanValue(row.ai_generation_paused, 'ai_generation_paused'),
        defaultInterfaceLang: stringValue(row.default_interface_lang, 'default_interface_lang') as SiteSettings['defaultInterfaceLang'],
        allowRegistration: booleanValue(row.allow_registration, 'allow_registration'),
        activeAiProvider: stringValue(row.active_ai_provider, 'active_ai_provider') as SiteSettings['activeAiProvider'],
      });
    });
  }
}

export const repository = new SupabaseRepository();
