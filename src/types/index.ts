export type CefrLevel = 'Pre-A1' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type UserRole = 'learner' | 'instructor' | 'admin' | 'superadmin';

export type LearningTrackId = 
  | 'track-a-foundations'
  | 'track-b-beginner-comm'
  | 'track-c-elementary-grammar'
  | 'track-d-intermediate'
  | 'track-f-ielts-prep';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  targetLevel: CefrLevel;
  currentLevel: CefrLevel;
  goal: 'ielts' | 'job_interview' | 'daily_spoken' | 'study_abroad' | 'academic';
  dailyTargetMinutes: number;
  streakDays: number;
  lastActiveDate: string;
  createdAt: string;
  interfaceLanguage: 'bn' | 'en';
}

export interface VerbForms {
  v1Base: string;          // e.g. speak
  v2PastSimple: string;    // e.g. spoke
  v3PastParticiple: string;// e.g. spoken
  v4ThirdPerson: string;   // e.g. speaks
  v5PresentParticiple: string; // e.g. speaking
}

export interface WordFamily {
  noun?: string;
  verb?: string;
  adjective?: string;
  adverb?: string;
}

export interface VocabularySense {
  id: string;
  meaningBn: string;
  definitionEn: string;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'adverb' | 'preposition' | 'conjunction' | 'interjection' | 'phrase' | 'idiom';
  exampleEn: string;
  exampleBn: string;
  collocations?: string[];
  commonMistakesBn?: string;
}

export interface VocabularyEntry {
  id: string;
  word: string;
  pronunciationIpa: string;
  pronunciationAudioUrl?: string;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase' | 'idiom';
  primaryMeaningBn: string;
  cefrLevel: CefrLevel;
  ieltsRelevant: boolean;
  senses: VocabularySense[];
  verbForms?: VerbForms;
  wordFamily?: WordFamily;
  synonyms: string[];
  antonyms: string[];
  sourceProvenance: string;
  hashFingerprint: string;
  createdAt: string;
}

export interface QuestionOption {
  id: string;
  textEn: string;
  textBn?: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'fill-in-the-blank' | 'reorder-sentence' | 'listening-select';
  questionPromptEn: string;
  questionPromptBn: string;
  options?: QuestionOption[];
  publicTokens?: string[];
  acceptedAnswers?: string[]; // Normalized acceptable strings for fill-in-the-blank
  explanationEn: string;
  explanationBn: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
}

export interface LessonExercise {
  id: string;
  title: string;
  instructionBn: string;
  questions: QuizQuestion[];
}

export interface LessonContent {
  id: string;
  courseId: string;
  moduleId: string;
  trackId: LearningTrackId;
  titleEn: string;
  titleBn: string;
  descriptionBn: string;
  cefrLevel: CefrLevel;
  orderIndex: number;
  estimatedMinutes: number;
  learningObjectivesBn: string[];
  prerequisites: string[];
  theoryBanglaMarkdown: string;
  vocabularySpotlight: string[]; // vocabulary entry IDs
  grammarRules: {
    ruleTitleBn: string;
    ruleExplanationBn: string;
    formula?: string;
    examples: { en: string; bn: string; note?: string }[];
    commonMistakes: { wrong: string; right: string; explanationBn: string }[];
  }[];
  exercises: LessonExercise;
  version: number;
  status: 'draft' | 'awaiting_review' | 'published' | 'archived';
  sourceProvenance: string;
  contentHash: string;
  updatedAt: string;
}

export interface CourseModule {
  id: string;
  trackId: LearningTrackId;
  titleEn: string;
  titleBn: string;
  descriptionBn: string;
  cefrLevel: CefrLevel;
  orderIndex: number;
  lessonIds: string[];
}

export interface CourseTrack {
  id: LearningTrackId;
  code: string;
  titleEn: string;
  titleBn: string;
  taglineBn: string;
  cefrLevelRange: string;
  descriptionBn: string;
  modules: CourseModule[];
}

export interface SrsCard {
  id: string;
  userId: string;
  itemType: 'vocabulary' | 'grammar_rule' | 'sentence';
  itemId: string;
  titleEn: string;
  titleBn: string;
  subtext: string;
  repetitionCount: number;
  easeFactor: number; // default 2.5
  intervalDays: number;
  dueDate: string; // ISO format
  lastReviewedDate?: string;
  lapses: number;
}

export interface NotebookItem {
  id: string;
  userId: string;
  entryType: 'vocabulary' | 'sentence' | 'grammar_note';
  title: string;
  translationBn: string;
  notes?: string;
  tags: string[];
  savedAt: string;
}

export interface LessonProgress {
  userId: string;
  lessonId: string;
  status: 'not_started' | 'in_progress' | 'completed';
  quizScorePercent?: number;
  completedAt?: string;
  lastAttemptAt: string;
}

export interface AiProviderConfig {
  id: string;
  providerKey: 'gemini' | 'groq' | 'openrouter' | 'mock';
  name: string;
  enabled: boolean;
  preferredModel: string;
  fallbackModel?: string;
  priority: number;
  maxDailyRequests: number;
  usedRequestsToday: number;
  maxTokensPerRequest: number;
  timeoutMs: number;
  healthState: 'healthy' | 'degraded' | 'unconfigured' | 'offline';
  lastHealthCheck?: string;
  lastErrorMessage?: string;
}

export interface ContentGenerationJob {
  id: string;
  idempotencyKey: string;
  taskType: 'generate_lesson' | 'generate_vocab_pack';
  targetLevel: CefrLevel;
  targetTrack: LearningTrackId;
  promptDescription: string;
  status: 'queued' | 'running' | 'validating' | 'awaiting_review' | 'completed' | 'failed' | 'skipped_duplicate';
  providerUsed?: string;
  modelUsed?: string;
  itemsGeneratedCount: number;
  duplicatesSkippedCount: number;
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
}

export interface AdminAuditLog {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  timestamp: string;
  ipAddress?: string;
}

export interface SpeakingPrompt {
  id: string;
  category: 'everyday' | 'roleplay' | 'interview' | 'ielts_part1' | 'ielts_part2' | 'ielts_part3';
  titleEn: string;
  titleBn: string;
  situationEn: string;
  situationBn: string;
  promptQuestionEn: string;
  promptQuestionBn: string;
  prepTimeSeconds: number;
  speakingTimeSeconds: number;
  usefulFrames: string[];
  targetVocabulary: { word: string; meaningBn: string }[];
  modelResponseEn: string;
  pronunciationTipsBn: string;
}

export interface SpeakingRecord {
  id: string;
  userId: string;
  promptId: string;
  promptTitle: string;
  recordedAt: string;
  durationSeconds: number;
  transcript?: string;
  selfRating: {
    fluency: number;
    pronunciation: number;
    vocabulary: number;
    grammar: number;
  };
  notes?: string;
}

export interface IeltsMockAttempt {
  id: string;
  userId: string;
  date: string;
  testType: 'academic' | 'general';
  listeningBand: number;
  readingBand: number;
  writingBand: number;
  speakingBand: number;
  overallBand: number;
  notes?: string;
}

export interface SiteSettings {
  siteTitle: string;
  taglineBn: string;
  maintenanceMode: boolean;
  aiGenerationPaused: boolean;
  defaultInterfaceLang: 'bn' | 'en';
  allowRegistration: boolean;
  activeAiProvider: 'gemini' | 'groq' | 'openrouter' | 'mock';
}
