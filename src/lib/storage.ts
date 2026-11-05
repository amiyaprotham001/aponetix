import {
  UserProfile,
  CourseTrack,
  LessonContent,
  VocabularyEntry,
  LessonProgress,
  NotebookItem,
  SrsCard,
  AiProviderConfig,
  ContentGenerationJob,
  AdminAuditLog,
  SiteSettings,
  CefrLevel,
  SpeakingRecord,
  IeltsMockAttempt,
} from '../types';
import { INITIAL_TRACKS, INITIAL_LESSONS } from '../data/curriculumSeed';
import { INITIAL_VOCABULARY } from '../data/vocabSeed';
import { calculateNextReview, isItemDue } from './srs';
import { computeFingerprint, checkAgainstExistingItems } from './dedup';
import { isSupabaseConfigured, persistProfileUpdates } from './supabase';
import { repository, RepositoryResult } from './repository';

const STORAGE_KEYS = {
  USER: 'fluentstep_user_profile',
  TRACKS: 'fluentstep_tracks',
  LESSONS: 'fluentstep_lessons',
  VOCAB: 'fluentstep_vocab',
  PROGRESS: 'fluentstep_progress',
  NOTEBOOK: 'fluentstep_notebook',
  SRS: 'fluentstep_srs',
  AI_PROVIDERS: 'fluentstep_ai_providers',
  JOBS: 'fluentstep_generation_jobs',
  AUDIT_LOGS: 'fluentstep_audit_logs',
  SETTINGS: 'fluentstep_settings',
  SPEAKING_RECORDS: 'fluentstep_speaking_records',
  IELTS_MOCKS: 'fluentstep_ielts_mocks',
};

// Safe JSON helper with fallback
function loadFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn(`Failed reading storage key "${key}":`, e);
    return defaultValue;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed writing storage key "${key}":`, e);
  }
}

function hasStoredValue(key: string): boolean {
  return typeof window !== 'undefined' && localStorage.getItem(key) !== null;
}

function logRepositoryFailure<T>(operation: string, result: RepositoryResult<T>): void {
  if (result.error) {
    console.error(`${operation} failed:`, result.error.message);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fluentstep-sync', {
        detail: { status: 'failed', message: `${operation}: ${result.error.message}` },
      }));
    }
    return;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fluentstep-sync', {
      detail: { status: 'synced', message: 'Cloud data synchronized.' },
    }));
  }
}

function canWriteToSupabase(): boolean {
  const userId = loadFromStorage<UserProfile>(STORAGE_KEYS.USER, DEFAULT_USER).id;
  return isSupabaseConfigured && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId);
}

function createStableUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Initial state factories
export const DEFAULT_USER: UserProfile = {
  id: '',
  name: '',
  email: '',
  role: 'learner',
  targetLevel: 'B2',
  currentLevel: 'Pre-A1',
  goal: 'ielts',
  dailyTargetMinutes: 20,
  streakDays: 3,
  lastActiveDate: new Date().toISOString().split('T')[0],
  createdAt: '',
  interfaceLanguage: 'bn',
};

export const DEFAULT_AI_PROVIDERS: AiProviderConfig[] = [
  {
    id: 'prov-gemini',
    providerKey: 'gemini',
    name: 'Google Gemini AI',
    enabled: false,
    preferredModel: 'gemini-2.5-flash',
    fallbackModel: 'gemini-2.5-flash-lite',
    priority: 1,
    maxDailyRequests: 1500,
    usedRequestsToday: 18,
    maxTokensPerRequest: 4096,
    timeoutMs: 12000,
    healthState: 'unconfigured',
  },
  {
    id: 'prov-groq',
    providerKey: 'groq',
    name: 'Groq Cloud Llama-3',
    enabled: false,
    preferredModel: 'llama-3.3-70b-versatile',
    priority: 2,
    maxDailyRequests: 1000,
    usedRequestsToday: 0,
    maxTokensPerRequest: 2048,
    timeoutMs: 8000,
    healthState: 'unconfigured',
  },
  {
    id: 'prov-openrouter',
    providerKey: 'openrouter',
    name: 'OpenRouter Free Tier',
    enabled: false,
    preferredModel: 'meta-llama/llama-3.2-3b-instruct:free',
    priority: 3,
    maxDailyRequests: 200,
    usedRequestsToday: 0,
    maxTokensPerRequest: 2048,
    timeoutMs: 15000,
    healthState: 'unconfigured',
  },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  siteTitle: 'FluentStep BD',
  taglineBn: 'ধাপে ধাপে ইংরেজি শিখুন। গড়ে তুলুন সাবলীলতা। আত্মবিশ্বাসের সাথে প্রস্তুতি নিন।',
  maintenanceMode: false,
  aiGenerationPaused: false,
  defaultInterfaceLang: 'bn',
  allowRegistration: true,
  activeAiProvider: 'gemini',
};

// Storage Service API
export class StorageService {
  // Profiles
  static getUser(): UserProfile {
    return loadFromStorage(STORAGE_KEYS.USER, DEFAULT_USER);
  }

  static setAuthenticatedUser(user: UserProfile): UserProfile {
    saveToStorage(STORAGE_KEYS.USER, user);
    return user;
  }

  static async syncAuthenticatedData(userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;

    const [curriculum, vocabulary, progress, srs, notebook, speaking, ielts] = await Promise.all([
      repository.getPublishedCurriculum(),
      repository.getPublishedVocabulary(),
      repository.getLessonProgress(userId),
      repository.getSrsCards(userId),
      repository.listNotebook(userId),
      repository.listSpeakingRecords(userId),
      repository.listIeltsAttempts(userId),
    ]);

    const failures = [curriculum, vocabulary, progress, srs, notebook, speaking, ielts]
      .filter(result => result.error !== null);
    if (failures.length > 0) {
      throw new Error(failures.map(result => result.error?.message).filter(Boolean).join('; '));
    }

    if (curriculum.data && curriculum.data.tracks.length > 0) {
      saveToStorage(STORAGE_KEYS.TRACKS, curriculum.data.tracks);
      saveToStorage(STORAGE_KEYS.LESSONS, curriculum.data.lessons);
    }
    if (vocabulary.data && vocabulary.data.length > 0) saveToStorage(STORAGE_KEYS.VOCAB, vocabulary.data);
    if (progress.data) saveToStorage(STORAGE_KEYS.PROGRESS, progress.data);
    if (srs.data) saveToStorage(STORAGE_KEYS.SRS, srs.data);
    if (notebook.data) saveToStorage(STORAGE_KEYS.NOTEBOOK, notebook.data);
    if (speaking.data) saveToStorage(STORAGE_KEYS.SPEAKING_RECORDS, speaking.data);
    if (ielts.data) saveToStorage(STORAGE_KEYS.IELTS_MOCKS, ielts.data);
  }

  static updateUser(updates: Partial<UserProfile>): UserProfile {
    const current = this.getUser();
    const safeUpdates = isSupabaseConfigured ? { ...updates, role: current.role, id: current.id } : updates;
    const updated = { ...current, ...safeUpdates };
    saveToStorage(STORAGE_KEYS.USER, updated);
    if (canWriteToSupabase()) {
      persistProfileUpdates(current.id, safeUpdates).catch(error => {
        console.error('Failed to persist profile update to Supabase:', error);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('fluentstep-sync', {
            detail: { status: 'failed', message: `Profile update: ${error instanceof Error ? error.message : 'Unknown error'}` },
          }));
        }
      });
    }
    return updated;
  }

  // Switch role between learner and admin for verification
  static setRole(role: 'learner' | 'admin' | 'superadmin'): UserProfile {
    if (isSupabaseConfigured) return this.getUser();
    const updated = this.updateUser({ role });
    this.addAuditLog('ROLE_SWITCH', 'profile', updated.id, `Role changed to ${role}`);
    return updated;
  }

  // Curriculum & Lessons
  static getTracks(): CourseTrack[] {
    return loadFromStorage(STORAGE_KEYS.TRACKS, INITIAL_TRACKS);
  }

  static getLessons(): LessonContent[] {
    return loadFromStorage(STORAGE_KEYS.LESSONS, INITIAL_LESSONS);
  }

  static getLessonById(id: string): LessonContent | undefined {
    const lessons = this.getLessons();
    return lessons.find(l => l.id === id);
  }

  static saveLesson(lesson: LessonContent): void {
    const lessons = this.getLessons();
    const idx = lessons.findIndex(l => l.id === lesson.id);
    if (idx >= 0) {
      lessons[idx] = lesson;
    } else {
      lessons.push(lesson);
    }

    saveToStorage(STORAGE_KEYS.LESSONS, lessons);
    if (canWriteToSupabase()) {
      repository.saveLesson(lesson)
        .then(result => logRepositoryFailure('Persisting lesson to Supabase', result))
        .catch(error => console.error('Persisting lesson to Supabase failed:', error));
    }
    this.addAuditLog('SAVE_LESSON', 'lesson', lesson.id, `Lesson "${lesson.titleEn}" saved`);
  }

  static updateLessonStatus(id: string, status: LessonContent['status']): LessonContent | undefined {
    const lessons = this.getLessons();
    const lesson = lessons.find(item => item.id === id);
    if (!lesson) return undefined;
    lesson.status = status;
    lesson.updatedAt = new Date().toISOString();
    saveToStorage(STORAGE_KEYS.LESSONS, lessons);
    if (canWriteToSupabase()) {
      repository.updateLessonStatus(id, status)
        .then(result => logRepositoryFailure('Updating lesson status in Supabase', result))
        .catch(error => console.error('Updating lesson status in Supabase failed:', error));
    }
    this.addAuditLog('UPDATE_LESSON_STATUS', 'lesson', id, `Lesson status changed to ${status}`);
    return lesson;
  }

  // Vocabulary
  static getVocabulary(): VocabularyEntry[] {
    return loadFromStorage(STORAGE_KEYS.VOCAB, INITIAL_VOCABULARY);
  }

  static saveVocabularyEntry(entry: VocabularyEntry): void {
    const list = this.getVocabulary();
    const idx = list.findIndex(v => v.id === entry.id);
    if (idx >= 0) {
      list[idx] = entry;
    } else {
      list.push(entry);
    }
    saveToStorage(STORAGE_KEYS.VOCAB, list);
    if (canWriteToSupabase()) {
      repository.saveVocabularyEntry(entry)
        .then(result => logRepositoryFailure('Persisting vocabulary to Supabase', result))
        .catch(error => console.error('Persisting vocabulary to Supabase failed:', error));
    }
    this.addAuditLog('SAVE_VOCABULARY', 'vocabulary', entry.id, `Word "${entry.word}" saved`);
  }

  // Progress
  static getProgressList(): LessonProgress[] {
    const allProgress = loadFromStorage<LessonProgress[]>(STORAGE_KEYS.PROGRESS, [
      {
        userId: 'usr-bangladesh-demo',
        lessonId: 'lesson-a1-alphabet-sounds',
        status: 'completed',
        quizScorePercent: 100,
        completedAt: '2026-01-01T10:00:00Z',
        lastAttemptAt: '2026-01-01T10:00:00Z',
      },
    ]);
    return allProgress.filter(progress => progress.userId === this.getUser().id);
  }

  static getLessonProgress(lessonId: string): LessonProgress | undefined {
    const list = this.getProgressList();
    return list.find(p => p.lessonId === lessonId);
  }

  static recordLessonCompletion(lessonId: string, quizScorePercent: number): LessonProgress {
    const user = this.getUser();
    const list = loadFromStorage<LessonProgress[]>(STORAGE_KEYS.PROGRESS, [
      {
        userId: 'usr-bangladesh-demo',
        lessonId: 'lesson-a1-alphabet-sounds',
        status: 'completed',
        quizScorePercent: 100,
        completedAt: '2026-01-01T10:00:00Z',
        lastAttemptAt: '2026-01-01T10:00:00Z',
      },
    ]);
    const existingIdx = list.findIndex(p => p.userId === user.id && p.lessonId === lessonId);
    const nowIso = new Date().toISOString();

    const newRecord: LessonProgress = {
      userId: user.id,
      lessonId,
      status: 'completed',
      quizScorePercent,
      completedAt: nowIso,
      lastAttemptAt: nowIso,
    };

    if (existingIdx >= 0) {
      list[existingIdx] = newRecord;
    } else {
      list.push(newRecord);
    }

    saveToStorage(STORAGE_KEYS.PROGRESS, list);
    if (canWriteToSupabase()) {
      repository.saveLessonProgress(newRecord)
        .then(result => logRepositoryFailure('Persisting lesson progress to Supabase', result))
        .catch(error => console.error('Persisting lesson progress to Supabase failed:', error));
    }

    // Also auto-add lesson's vocabulary spotlight to SRS cards!
    const lesson = this.getLessonById(lessonId);
    if (lesson && lesson.vocabularySpotlight) {
      const vocabList = this.getVocabulary();
      for (const vocabId of lesson.vocabularySpotlight) {
        const word = vocabList.find(v => v.id === vocabId);
        if (word) {
          this.createOrUpdateSrsCard({
            itemType: 'vocabulary',
            itemId: word.id,
            titleEn: word.word,
            titleBn: word.primaryMeaningBn,
            subtext: `${word.partOfSpeech} - ${word.senses[0]?.exampleEn || ''}`,
          });
        }
      }
    }

    return newRecord;
  }

  // SRS Cards
  static getSrsCards(): SrsCard[] {
    const defaultCards: SrsCard[] = [
      {
        id: 'srs-1',
        userId: 'usr-bangladesh-demo',
        itemType: 'vocabulary',
        itemId: 'vocab-achieve',
        titleEn: 'achieve',
        titleBn: 'অর্জন করা বা সফল হওয়া',
        subtext: 'verb - She worked hard to achieve her dream.',
        repetitionCount: 1,
        easeFactor: 2.5,
        intervalDays: 1,
        dueDate: new Date().toISOString(), // Due today!
        lapses: 0,
      },
      {
        id: 'srs-2',
        userId: 'usr-bangladesh-demo',
        itemType: 'vocabulary',
        itemId: 'vocab-speak',
        titleEn: 'speak',
        titleBn: 'কথা বলা',
        subtext: 'verb - He speaks English with confidence.',
        repetitionCount: 2,
        easeFactor: 2.6,
        intervalDays: 6,
        dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
        lapses: 0,
      },
    ];
    return loadFromStorage<SrsCard[]>(STORAGE_KEYS.SRS, defaultCards)
      .filter(card => card.userId === this.getUser().id);
  }

  static getDueSrsCards(): SrsCard[] {
    const cards = this.getSrsCards();
    return cards.filter(c => isItemDue(c.dueDate));
  }

  static createOrUpdateSrsCard(data: {
    itemType: 'vocabulary' | 'grammar_rule' | 'sentence';
    itemId: string;
    titleEn: string;
    titleBn: string;
    subtext: string;
  }): SrsCard {
    const storedCards = loadFromStorage<SrsCard[]>(STORAGE_KEYS.SRS, []);
    const allCards = hasStoredValue(STORAGE_KEYS.SRS) ? storedCards : this.getSrsCards();
    const cards = allCards.filter(card => card.userId === this.getUser().id);
    const existing = cards.find(c => c.itemType === data.itemType && c.itemId === data.itemId);
    if (existing) return existing;

    const user = this.getUser();
    const newCard: SrsCard = {
      id: `srs-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: user.id,
      itemType: data.itemType,
      itemId: data.itemId,
      titleEn: data.titleEn,
      titleBn: data.titleBn,
      subtext: data.subtext,
      repetitionCount: 0,
      easeFactor: 2.5,
      intervalDays: 1,
      dueDate: new Date().toISOString(),
      lapses: 0,
    };
    allCards.push(newCard);
    saveToStorage(STORAGE_KEYS.SRS, allCards);
    if (canWriteToSupabase()) {
      repository.saveSrsCard(newCard)
        .then(result => logRepositoryFailure('Persisting SRS card to Supabase', result))
        .catch(error => console.error('Persisting SRS card to Supabase failed:', error));
    }
    return newCard;
  }

  static reviewSrsCard(cardId: string, quality: number): SrsCard | undefined {
    const storedCards = loadFromStorage<SrsCard[]>(STORAGE_KEYS.SRS, []);
    const allCards = hasStoredValue(STORAGE_KEYS.SRS) ? storedCards : this.getSrsCards();
    const cards = allCards.filter(card => card.userId === this.getUser().id);
    const card = cards.find(c => c.id === cardId);
    if (!card) return undefined;

    const result = calculateNextReview({
      quality,
      repetitionCount: card.repetitionCount,
      easeFactor: card.easeFactor,
      intervalDays: card.intervalDays,
    });

    card.repetitionCount = result.repetitionCount;
    card.easeFactor = result.easeFactor;
    card.intervalDays = result.intervalDays;
    card.dueDate = result.nextDueDate.toISOString();
    card.lastReviewedDate = new Date().toISOString();
    if (result.isLapse) card.lapses += 1;

    saveToStorage(STORAGE_KEYS.SRS, allCards);
    if (canWriteToSupabase()) {
      repository.saveSrsCard(card)
        .then(result => logRepositoryFailure('Persisting SRS review to Supabase', result))
        .catch(error => console.error('Persisting SRS review to Supabase failed:', error));
    }
    return card;
  }

  static saveSrsCards(cards: SrsCard[]): void {
    const userId = this.getUser().id;
    const storedCards = loadFromStorage<SrsCard[]>(STORAGE_KEYS.SRS, []);
    const allCards = hasStoredValue(STORAGE_KEYS.SRS) ? storedCards : this.getSrsCards();
    const otherUsersCards = allCards.filter(card => card.userId !== userId);
    saveToStorage(STORAGE_KEYS.SRS, [...otherUsersCards, ...cards.filter(card => card.userId === userId)]);
  }

  // Notebook
  static getNotebook(): NotebookItem[] {
    const defaultNotes: NotebookItem[] = [
      {
        id: 'nb-1',
        userId: 'usr-bangladesh-demo',
        entryType: 'vocabulary',
        title: 'significant',
        translationBn: 'উল্লেখযোগ্য, গুরুত্বপূর্ণ',
        notes: 'IELTS Writing Task 1 এ "big increase" না লিখে "significant increase" লিখব।',
        tags: ['IELTS', 'Writing', 'Band7+'],
        savedAt: '2026-01-02T10:00:00Z',
      },
    ];
    return loadFromStorage<NotebookItem[]>(STORAGE_KEYS.NOTEBOOK, defaultNotes)
      .filter(note => note.userId === this.getUser().id);
  }

  static addToNotebook(item: Omit<NotebookItem, 'id' | 'userId' | 'savedAt'>): NotebookItem {
    const storedNotes = loadFromStorage<NotebookItem[]>(STORAGE_KEYS.NOTEBOOK, []);
    const allNotes = hasStoredValue(STORAGE_KEYS.NOTEBOOK) ? storedNotes : this.getNotebook();
    const user = this.getUser();
    const newItem: NotebookItem = {
      ...item,
      id: createStableUuid(),
      userId: user.id,
      savedAt: new Date().toISOString(),
    };
    allNotes.unshift(newItem);
    saveToStorage(STORAGE_KEYS.NOTEBOOK, allNotes);
    if (canWriteToSupabase()) {
      repository.createNotebookItem(newItem)
        .then(result => logRepositoryFailure('Persisting notebook item to Supabase', result))
        .catch(error => console.error('Persisting notebook item to Supabase failed:', error));
    }
    return newItem;
  }

  static removeFromNotebook(id: string): void {
    const storedNotes = loadFromStorage<NotebookItem[]>(STORAGE_KEYS.NOTEBOOK, []);
    const allNotes = hasStoredValue(STORAGE_KEYS.NOTEBOOK) ? storedNotes : this.getNotebook();
    const note = allNotes.find(item => item.id === id);
    if (!note || note.userId !== this.getUser().id) return;
    saveToStorage(STORAGE_KEYS.NOTEBOOK, allNotes.filter(item => item.id !== id));
    if (canWriteToSupabase()) {
      repository.deleteNotebookItem(id)
        .then(result => logRepositoryFailure('Deleting notebook item from Supabase', result))
        .catch(error => console.error('Deleting notebook item from Supabase failed:', error));
    }
  }

  // AI Providers & Settings
  static getAiProviders(): AiProviderConfig[] {
    const stored = loadFromStorage<AiProviderConfig[]>(STORAGE_KEYS.AI_PROVIDERS, DEFAULT_AI_PROVIDERS);
    const providers = stored.map(provider => {
      if (provider.providerKey === 'mock') {
        return {
          ...provider,
          enabled: !isSupabaseConfigured,
          healthState: isSupabaseConfigured ? 'offline' as const : 'healthy' as const,
        };
      }
      return provider;
    });
    saveToStorage(STORAGE_KEYS.AI_PROVIDERS, providers);
    return providers;
  }

  static updateAiProvider(providerKey: string, updates: Partial<AiProviderConfig>): void {
    const list = this.getAiProviders();
    const idx = list.findIndex(p => p.providerKey === providerKey);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...updates };
      saveToStorage(STORAGE_KEYS.AI_PROVIDERS, list);
      if (canWriteToSupabase()) {
        repository.upsertAiProvider(list[idx])
          .then(result => logRepositoryFailure('Persisting AI provider configuration', result))
          .catch(error => console.error('Persisting AI provider configuration failed:', error));
      }
      this.addAuditLog('UPDATE_PROVIDER', 'ai_provider', providerKey, `Updated config for ${providerKey}`);
    }
  }

  static getSettings(): SiteSettings {
    const settings = loadFromStorage<SiteSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    if (isSupabaseConfigured && settings.activeAiProvider === 'mock') {
      return { ...settings, activeAiProvider: 'gemini' };
    }
    return settings;
  }

  static updateSettings(updates: Partial<SiteSettings>): void {
    const curr = this.getSettings();
    const updated = { ...curr, ...updates };
    saveToStorage(STORAGE_KEYS.SETTINGS, updated);
    if (canWriteToSupabase()) {
      repository.upsertSiteSettings(updated)
        .then(result => logRepositoryFailure('Persisting site settings', result))
        .catch(error => console.error('Persisting site settings failed:', error));
    }
    this.addAuditLog('UPDATE_SETTINGS', 'settings', 'global', JSON.stringify(updates));
  }

  // Generation Jobs
  static getGenerationJobs(): ContentGenerationJob[] {
    return loadFromStorage<ContentGenerationJob[]>(STORAGE_KEYS.JOBS, [
      {
        id: 'job-seed-01',
        idempotencyKey: 'seed_vocab_b1_expansion',
        taskType: 'generate_vocab_pack',
        targetLevel: 'B1',
        targetTrack: 'track-b-beginner-comm',
        promptDescription: 'Generate high-frequency daily vocabulary for public transport & market transactions.',
        status: 'completed',
        providerUsed: 'gemini',
        modelUsed: 'gemini-2.5-flash',
        itemsGeneratedCount: 6,
        duplicatesSkippedCount: 2,
        createdAt: '2026-01-02T12:00:00Z',
        completedAt: '2026-01-02T12:00:05Z',
      },
    ]);
  }

  static createGenerationJob(params: {
    taskType: ContentGenerationJob['taskType'];
    targetLevel: CefrLevel;
    targetTrack: ContentGenerationJob['targetTrack'];
    promptDescription: string;
  }): ContentGenerationJob {
    const jobs = this.getGenerationJobs();
    const idempotencyKey = computeFingerprint(
      `${params.taskType}_${params.targetLevel}_${params.targetTrack}_${params.promptDescription}`
    );

    // Check if duplicate job already exists
    const existing = jobs.find(j => j.idempotencyKey === idempotencyKey && j.status !== 'failed');
    if (existing) {
      return existing;
    }

    const newJob: ContentGenerationJob = {
      id: `job-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      idempotencyKey,
      taskType: params.taskType,
      targetLevel: params.targetLevel,
      targetTrack: params.targetTrack,
      promptDescription: params.promptDescription,
      status: 'queued',
      itemsGeneratedCount: 0,
      duplicatesSkippedCount: 0,
      createdAt: new Date().toISOString(),
    };

    jobs.unshift(newJob);
    saveToStorage(STORAGE_KEYS.JOBS, jobs);
    if (canWriteToSupabase()) {
      repository.createGenerationJob(newJob)
        .then(result => logRepositoryFailure('Persisting generation job to Supabase', result))
        .catch(error => console.error('Persisting generation job to Supabase failed:', error));
    }
    this.addAuditLog('CREATE_JOB', 'generation_job', newJob.id, `Job queued: ${params.taskType}`);
    return newJob;
  }

  static updateJobStatus(
    jobId: string,
    status: ContentGenerationJob['status'],
    details?: {
      providerUsed?: string;
      modelUsed?: string;
      itemsGeneratedCount?: number;
      duplicatesSkippedCount?: number;
      errorMessage?: string;
    }
  ): void {
    const jobs = this.getGenerationJobs();
    const job = jobs.find(j => j.id === jobId);
    if (job) {
      job.status = status;
      if (details) {
        if (details.providerUsed) job.providerUsed = details.providerUsed;
        if (details.modelUsed) job.modelUsed = details.modelUsed;
        if (details.itemsGeneratedCount !== undefined) job.itemsGeneratedCount = details.itemsGeneratedCount;
        if (details.duplicatesSkippedCount !== undefined) job.duplicatesSkippedCount = details.duplicatesSkippedCount;
        if (details.errorMessage !== undefined) job.errorMessage = details.errorMessage;
      }
      if (status === 'completed' || status === 'failed' || status === 'skipped_duplicate') {
        job.completedAt = new Date().toISOString();
      }
      saveToStorage(STORAGE_KEYS.JOBS, jobs);
      if (canWriteToSupabase()) {
        repository.updateGenerationJob(jobId, job)
          .then(result => logRepositoryFailure('Persisting generation job update to Supabase', result))
          .catch(error => console.error('Persisting generation job update to Supabase failed:', error));
      }
    }
  }

  // Audit Logs
  static getAuditLogs(): AdminAuditLog[] {
    return loadFromStorage<AdminAuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, [
      {
        id: 'log-1',
        userId: 'usr-admin-bootstrap',
        userEmail: 'admin@fluentstep.bd',
        action: 'SYSTEM_BOOTSTRAP',
        targetType: 'system',
        targetId: 'fluentstep-core',
        details: 'Initial system seed and baseline curriculum loaded successfully.',
        timestamp: '2026-01-01T00:00:00Z',
      },
    ]);
  }

  static addAuditLog(action: string, targetType: string, targetId: string, details: string): void {
    const logs = this.getAuditLogs();
    const user = this.getUser();
    const newLog: AdminAuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: user.id,
      userEmail: user.email,
      action,
      targetType,
      targetId,
      details,
      timestamp: new Date().toISOString(),
    };
    logs.unshift(newLog);
    // Keep max 200 logs
    if (logs.length > 200) logs.pop();
    saveToStorage(STORAGE_KEYS.AUDIT_LOGS, logs);
    if (canWriteToSupabase()) {
      repository.appendAuditLog(newLog)
        .then(result => logRepositoryFailure('Persisting audit log to Supabase', result))
        .catch(error => console.error('Persisting audit log to Supabase failed:', error));
    }
  }

  // Speaking Practice Records
  static getSpeakingRecords(): SpeakingRecord[] {
    const defaultRecords: SpeakingRecord[] = [
      {
        id: 'speak-rec-1',
        userId: 'usr-bangladesh-demo',
        promptId: 'spk-daily-1',
        promptTitle: 'Introducing Yourself & Career Aspirations',
        recordedAt: '2026-01-02T14:30:00Z',
        durationSeconds: 45,
        transcript: 'Hello, my name is Shakil. I graduated from university in Dhaka and I am preparing for my IELTS exam to study abroad.',
        selfRating: {
          fluency: 4,
          pronunciation: 3,
          vocabulary: 4,
          grammar: 4,
        },
        notes: 'Need to focus on pausing less frequently during long sentences.',
      },
    ];
    return loadFromStorage<SpeakingRecord[]>(STORAGE_KEYS.SPEAKING_RECORDS, defaultRecords)
      .filter(record => record.userId === this.getUser().id);
  }

  static saveSpeakingRecord(record: SpeakingRecord): void {
    const storedRecords = loadFromStorage<SpeakingRecord[]>(STORAGE_KEYS.SPEAKING_RECORDS, []);
    const allRecords = hasStoredValue(STORAGE_KEYS.SPEAKING_RECORDS) ? storedRecords : this.getSpeakingRecords();
    const ownedRecord = { ...record, id: createStableUuid(), userId: this.getUser().id };
    allRecords.unshift(ownedRecord);
    saveToStorage(STORAGE_KEYS.SPEAKING_RECORDS, allRecords);
    if (canWriteToSupabase()) {
      repository.createSpeakingRecord(ownedRecord)
        .then(result => logRepositoryFailure('Persisting speaking record to Supabase', result))
        .catch(error => console.error('Persisting speaking record to Supabase failed:', error));
    }
    this.addAuditLog('SPEAKING_RECORD_SAVED', 'speaking', ownedRecord.id, `Practice session saved: ${ownedRecord.promptTitle}`);
  }

  static deleteSpeakingRecord(id: string): void {
    const storedRecords = loadFromStorage<SpeakingRecord[]>(STORAGE_KEYS.SPEAKING_RECORDS, []);
    const record = storedRecords.find(item => item.id === id);
    if (!record || record.userId !== this.getUser().id) return;
    saveToStorage(STORAGE_KEYS.SPEAKING_RECORDS, storedRecords.filter(item => item.id !== id));
    if (canWriteToSupabase()) {
      repository.deleteSpeakingRecord(id)
        .then(result => logRepositoryFailure('Deleting speaking record from Supabase', result))
        .catch(error => console.error('Deleting speaking record from Supabase failed:', error));
    }
  }

  // IELTS Mock Attempts
  static getIeltsMockAttempts(): IeltsMockAttempt[] {
    const defaultAttempts: IeltsMockAttempt[] = [
      {
        id: 'mock-1',
        userId: 'usr-bangladesh-demo',
        date: '2026-01-02',
        testType: 'academic',
        listeningBand: 7.0,
        readingBand: 7.0,
        writingBand: 6.5,
        speakingBand: 7.0,
        overallBand: 7.0,
        notes: 'First diagnostic mock test completed.',
      },
    ];
    return loadFromStorage<IeltsMockAttempt[]>(STORAGE_KEYS.IELTS_MOCKS, defaultAttempts)
      .filter(attempt => attempt.userId === this.getUser().id);
  }

  static saveIeltsMockAttempt(attempt: IeltsMockAttempt): void {
    const storedAttempts = loadFromStorage<IeltsMockAttempt[]>(STORAGE_KEYS.IELTS_MOCKS, []);
    const allAttempts = hasStoredValue(STORAGE_KEYS.IELTS_MOCKS) ? storedAttempts : this.getIeltsMockAttempts();
    const ownedAttempt = { ...attempt, id: createStableUuid(), userId: this.getUser().id };
    allAttempts.unshift(ownedAttempt);
    saveToStorage(STORAGE_KEYS.IELTS_MOCKS, allAttempts);
    if (canWriteToSupabase()) {
      repository.createIeltsAttempt(ownedAttempt)
        .then(result => logRepositoryFailure('Persisting IELTS attempt to Supabase', result))
        .catch(error => console.error('Persisting IELTS attempt to Supabase failed:', error));
    }
    this.addAuditLog('IELTS_MOCK_SAVED', 'mock_test', ownedAttempt.id, `IELTS mock score saved: Band ${ownedAttempt.overallBand}`);
  }

  // Full Export, Import, and Reset
  static exportAllDataJson(): string {
    return JSON.stringify({
      user: this.getUser(),
      tracks: this.getTracks(),
      lessons: this.getLessons(),
      vocabulary: this.getVocabulary(),
      progress: this.getProgressList(),
      notebook: this.getNotebook(),
      srs: this.getSrsCards(),
      aiProviders: this.getAiProviders(),
      jobs: this.getGenerationJobs(),
      settings: this.getSettings(),
      speakingRecords: this.getSpeakingRecords(),
      ieltsMocks: this.getIeltsMockAttempts(),
      exportedAt: new Date().toISOString(),
    }, null, 2);
  }

  static importDataJson(jsonString: string): { success: boolean; message: string } {
    try {
      const data: unknown = JSON.parse(jsonString);
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { success: false, message: 'ব্যাকআপ অবজেক্ট ফরম্যাটে হতে হবে।' };
      }
      const backup = data as Record<string, unknown>;
      const currentUser = this.getUser();

      if (backup.user && typeof backup.user === 'object' && !Array.isArray(backup.user)) {
        const importedUser = backup.user as Partial<UserProfile>;
        const importedName = typeof importedUser.name === 'string' ? importedUser.name.trim() : '';
        const importedEmail = typeof importedUser.email === 'string' ? importedUser.email.trim() : '';
        const validName = importedName.length > 0;
        const validEmail = importedEmail.includes('@');
        if (validName && validEmail) {
          saveToStorage(STORAGE_KEYS.USER, {
            ...currentUser,
            name: importedName,
            email: importedEmail,
            targetLevel: importedUser.targetLevel || currentUser.targetLevel,
            currentLevel: importedUser.currentLevel || currentUser.currentLevel,
            goal: importedUser.goal || currentUser.goal,
            dailyTargetMinutes: importedUser.dailyTargetMinutes || currentUser.dailyTargetMinutes,
            interfaceLanguage: importedUser.interfaceLanguage || currentUser.interfaceLanguage,
            id: currentUser.id,
            role: currentUser.role,
          });
        }
      }
      if (Array.isArray(backup.tracks)) saveToStorage(STORAGE_KEYS.TRACKS, backup.tracks);
      if (Array.isArray(backup.lessons)) saveToStorage(STORAGE_KEYS.LESSONS, backup.lessons);
      if (Array.isArray(backup.vocabulary)) saveToStorage(STORAGE_KEYS.VOCAB, backup.vocabulary);
      if (Array.isArray(backup.progress)) saveToStorage(STORAGE_KEYS.PROGRESS, backup.progress.filter(item => item && typeof item === 'object' && (item as LessonProgress).userId === currentUser.id));
      if (Array.isArray(backup.notebook)) saveToStorage(STORAGE_KEYS.NOTEBOOK, backup.notebook.filter(item => item && typeof item === 'object' && (item as NotebookItem).userId === currentUser.id));
      if (Array.isArray(backup.srs)) saveToStorage(STORAGE_KEYS.SRS, backup.srs.filter(item => item && typeof item === 'object' && (item as SrsCard).userId === currentUser.id));
      if (Array.isArray(backup.jobs)) saveToStorage(STORAGE_KEYS.JOBS, backup.jobs);
      if (Array.isArray(backup.speakingRecords)) saveToStorage(STORAGE_KEYS.SPEAKING_RECORDS, backup.speakingRecords.filter(item => item && typeof item === 'object' && (item as SpeakingRecord).userId === currentUser.id));
      if (Array.isArray(backup.ieltsMocks)) saveToStorage(STORAGE_KEYS.IELTS_MOCKS, backup.ieltsMocks.filter(item => item && typeof item === 'object' && (item as IeltsMockAttempt).userId === currentUser.id));
      if (backup.settings && typeof backup.settings === 'object' && !Array.isArray(backup.settings)) {
        const importedSettings = backup.settings as Partial<SiteSettings>;
        saveToStorage(STORAGE_KEYS.SETTINGS, {
          ...this.getSettings(),
          maintenanceMode: importedSettings.maintenanceMode === true,
          aiGenerationPaused: importedSettings.aiGenerationPaused === true,
          allowRegistration: importedSettings.allowRegistration !== false,
          activeAiProvider: 'gemini',
        });
      }

      this.addAuditLog('IMPORT_DATA', 'system', 'all', 'Data successfully restored from imported JSON backup.');
      return { success: true, message: 'সফলভাবে ডেটা ইমপোর্ট সম্পন্ন হয়েছে!' };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'অজানা ত্রুটি';
      return { success: false, message: `ভুল JSON ফরম্যাট: ${message}` };
    }
  }

  static resetToDefault(): void {
    if (typeof window === 'undefined') return;
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
    saveToStorage(STORAGE_KEYS.USER, DEFAULT_USER);
    saveToStorage(STORAGE_KEYS.TRACKS, INITIAL_TRACKS);
    saveToStorage(STORAGE_KEYS.LESSONS, INITIAL_LESSONS);
    saveToStorage(STORAGE_KEYS.VOCAB, INITIAL_VOCABULARY);
    saveToStorage(STORAGE_KEYS.AI_PROVIDERS, DEFAULT_AI_PROVIDERS);
    saveToStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  }
}
