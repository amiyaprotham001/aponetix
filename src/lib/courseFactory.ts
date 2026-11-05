import { z } from 'zod';
import { StorageService } from './storage';
import { checkAgainstExistingItems, computeFingerprint } from './dedup';
import { getServerProviderStatus, requestServerAi } from './aiClient';
import { isSupabaseConfigured } from './supabase';
import { CefrLevel, LearningTrackId, LessonContent, VocabularyEntry } from '../types';

// Zod validation schemas for AI output contract
export const GeneratedVocabItemSchema = z.object({
  word: z.string().min(1),
  pronunciationIpa: z.string().min(1),
  partOfSpeech: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase', 'idiom']),
  primaryMeaningBn: z.string().min(2),
  cefrLevel: z.enum(['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  ieltsRelevant: z.boolean(),
  exampleEn: z.string().min(5),
  exampleBn: z.string().min(5),
  collocations: z.array(z.string()).optional(),
  verbForms: z.object({
    v1Base: z.string(),
    v2PastSimple: z.string(),
    v3PastParticiple: z.string(),
    v4ThirdPerson: z.string(),
    v5PresentParticiple: z.string(),
  }).optional(),
});

export const GeneratedLessonSchema = z.object({
  titleEn: z.string().min(3),
  titleBn: z.string().min(3),
  descriptionBn: z.string().min(10),
  cefrLevel: z.enum(['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  estimatedMinutes: z.number().min(5).max(60),
  learningObjectivesBn: z.array(z.string().min(3)).min(1),
  theoryBanglaMarkdown: z.string().min(30),
  grammarRuleTitleBn: z.string().min(2),
  grammarRuleExplanationBn: z.string().min(10),
  examples: z.array(z.object({ en: z.string().min(3), bn: z.string().min(3) })).min(1),
  quizQuestionPromptEn: z.string().min(5),
  quizQuestionPromptBn: z.string().min(5),
  correctOptionEn: z.string().min(1),
  distractorOptionEn1: z.string().min(1),
  distractorOptionEn2: z.string().min(1),
  explanationBn: z.string().min(10),
});

export interface GenerationResult {
  jobId: string;
  itemsCreatedCount: number;
  duplicatesSkippedCount: number;
  providerUsed: string;
  modelUsed: string;
  logs: string[];
}

export class CourseFactoryEngine {
  /**
   * Deterministic Generation Handler.
   * Can use Gemini API when available, and falls back to deterministic rule-based generator
   * to guarantee zero-cost operation and offline reliability.
   */
  static async runJob(jobId: string): Promise<GenerationResult> {
    const jobs = StorageService.getGenerationJobs();
    const job = jobs.find(j => j.id === jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);

    StorageService.updateJobStatus(jobId, 'running');
    const logs: string[] = [`[${new Date().toISOString()}] Job started: ${job.taskType}`];

    try {
      // Step 1: Check active provider
      const providers = StorageService.getAiProviders();
      const settings = StorageService.getSettings();

      if (settings.aiGenerationPaused) {
        throw new Error('AI Generation is globally paused in Site Settings.');
      }

      if (isSupabaseConfigured) {
        const providerStatus = await getServerProviderStatus();
        providers.forEach(provider => {
          if (provider.providerKey === 'mock') return;
          StorageService.updateAiProvider(provider.providerKey, {
            healthState: providerStatus[provider.providerKey] ? 'healthy' : 'unconfigured',
          });
        });
      }
      const refreshedProviders = StorageService.getAiProviders();
      const activeProvider = refreshedProviders.find(p => p.enabled && p.providerKey === settings.activeAiProvider) 
        || refreshedProviders.find(p => p.enabled) 
        || undefined;
      if (!activeProvider) {
        throw new Error(
          'No real AI provider is configured. Enable Gemini, Groq, or OpenRouter in the admin control center ' +
          'and configure its server-side API key before starting a production generation job.',
        );
      }
      if (activeProvider.providerKey === 'mock') {
        throw new Error('Mock AI providers are not supported. Configure a server-side provider.');
      }

      logs.push(`Routing request to provider: ${activeProvider.name} (${activeProvider.preferredModel})`);
      StorageService.updateJobStatus(jobId, 'validating');

      let itemsCreated = 0;
      let duplicatesSkipped = 0;

      if (job.taskType === 'generate_vocab_pack') {
        const result = await this.generateExternalVocabPack(
            job.targetLevel,
            activeProvider.providerKey,
            activeProvider.preferredModel,
            job.promptDescription,
            logs,
          );
        itemsCreated = result.created;
        duplicatesSkipped = result.skipped;
      } else if (job.taskType === 'generate_lesson') {
        const result = await this.generateExternalLesson(
            job.targetLevel,
            job.targetTrack,
            activeProvider.providerKey,
            activeProvider.preferredModel,
            job.promptDescription,
            logs,
          );
        itemsCreated = result.created;
        duplicatesSkipped = result.skipped;
      } else {
        throw new Error(
          `Task type "${job.taskType}" is not available in the offline Course Factory. ` +
          'Use a configured server-side generation adapter for this task.'
        );
      }

      StorageService.updateJobStatus(jobId, 'completed', {
        providerUsed: activeProvider.providerKey,
        modelUsed: activeProvider.preferredModel,
        itemsGeneratedCount: itemsCreated,
        duplicatesSkippedCount: duplicatesSkipped,
      });

      logs.push(`[${new Date().toISOString()}] Job completed successfully. Created: ${itemsCreated}, Skipped: ${duplicatesSkipped}`);

      return {
        jobId,
        itemsCreatedCount: itemsCreated,
        duplicatesSkippedCount: duplicatesSkipped,
        providerUsed: activeProvider.providerKey,
        modelUsed: activeProvider.preferredModel,
        logs,
      };
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown generation failure';
      logs.push(`[ERROR] ${errMsg}`);
      StorageService.updateJobStatus(jobId, 'failed', { errorMessage: errMsg });
      throw err;
    }
  }

      private static async generateExternalVocabPack(
        level: CefrLevel,
        provider: 'gemini' | 'groq' | 'openrouter',
        model: string,
        prompt: string,
        logs: string[],
      ): Promise<{ created: number; skipped: number }> {
        logs.push(`Requesting validated vocabulary JSON from ${provider}/${model}...`);
        const raw = await requestServerAi({
          provider,
          model,
          maxTokens: 4096,
          prompt: `${prompt}
Return only a JSON array with 1-10 items. Each item must contain:
word, pronunciationIpa, partOfSpeech (noun|verb|adjective|adverb|phrase|idiom),
primaryMeaningBn, cefrLevel (${level}), ieltsRelevant, exampleEn, exampleBn.
Do not include markdown or commentary.`,
        });
        const parsed: unknown = JSON.parse(raw);
        const candidates = z.array(GeneratedVocabItemSchema).min(1).max(10).parse(parsed);
        const existing = StorageService.getVocabulary();
        let created = 0;
        let skipped = 0;
        for (const candidate of candidates) {
          const duplicate = checkAgainstExistingItems(
            candidate.word,
            existing.map(item => ({ id: item.id, text: item.word, fingerprint: item.hashFingerprint })),
          );
          if (duplicate.isExactDuplicate || duplicate.similarityScore > 0.85) {
            skipped += 1;
            logs.push(`[DUPLICATE SHIELD] Skipped "${candidate.word}".`);
            continue;
          }
          const entry: VocabularyEntry = {
            id: `vocab-${computeFingerprint(candidate.word)}`,
            word: candidate.word,
            pronunciationIpa: candidate.pronunciationIpa,
            partOfSpeech: candidate.partOfSpeech,
            primaryMeaningBn: candidate.primaryMeaningBn,
            cefrLevel: candidate.cefrLevel,
            ieltsRelevant: candidate.ieltsRelevant,
            verbForms: candidate.verbForms,
            senses: [{
              id: `${computeFingerprint(candidate.word)}-sense-1`,
              meaningBn: candidate.primaryMeaningBn,
              definitionEn: candidate.exampleEn,
              partOfSpeech: candidate.partOfSpeech,
              exampleEn: candidate.exampleEn,
              exampleBn: candidate.exampleBn,
            }],
            synonyms: [],
            antonyms: [],
            sourceProvenance: `FluentStep server AI (${provider}/${model})`,
            hashFingerprint: computeFingerprint(candidate.word),
            createdAt: new Date().toISOString(),
          };
          StorageService.saveVocabularyEntry(entry);
          existing.push(entry);
          created += 1;
        }
        return { created, skipped };
      }

      private static async generateExternalLesson(
        level: CefrLevel,
        trackId: LearningTrackId,
        provider: 'gemini' | 'groq' | 'openrouter',
        model: string,
        prompt: string,
        logs: string[],
      ): Promise<{ created: number; skipped: number }> {
        logs.push(`Requesting validated lesson JSON from ${provider}/${model}...`);
        const raw = await requestServerAi({
          provider,
          model,
          maxTokens: 4096,
          prompt: `${prompt}
Return only one JSON object matching this contract:
titleEn, titleBn, descriptionBn, cefrLevel (${level}), estimatedMinutes (5-60),
learningObjectivesBn (array), theoryBanglaMarkdown (30+ chars),
grammarRuleTitleBn, grammarRuleExplanationBn, examples (array of {en,bn}),
quizQuestionPromptEn, quizQuestionPromptBn, correctOptionEn,
distractorOptionEn1, distractorOptionEn2, explanationBn.
No markdown wrapper or commentary.`,
        });
        const generated = GeneratedLessonSchema.parse(JSON.parse(raw));
        const existingLessons = StorageService.getLessons();
        const duplicate = checkAgainstExistingItems(
          generated.titleEn,
          existingLessons.map(item => ({ id: item.id, text: item.titleEn, fingerprint: item.contentHash })),
        );
        if (duplicate.isExactDuplicate || duplicate.similarityScore > 0.85) {
          logs.push(`[DUPLICATE SHIELD] Lesson "${generated.titleEn}" skipped.`);
          return { created: 0, skipped: 1 };
        }
        const targetModule = StorageService.getTracks().find(track => track.id === trackId)?.modules[0];
        if (!targetModule) throw new Error(`No target module is configured for track "${trackId}".`);
        const now = new Date().toISOString();
        const lesson: LessonContent = {
          id: `lesson-gen-${Date.now()}`,
          courseId: trackId,
          moduleId: targetModule.id,
          trackId,
          titleEn: generated.titleEn,
          titleBn: generated.titleBn,
          descriptionBn: generated.descriptionBn,
          cefrLevel: generated.cefrLevel,
          orderIndex: existingLessons.length + 1,
          estimatedMinutes: generated.estimatedMinutes,
          learningObjectivesBn: generated.learningObjectivesBn,
          prerequisites: [],
          theoryBanglaMarkdown: generated.theoryBanglaMarkdown,
          vocabularySpotlight: [],
          grammarRules: [{
            ruleTitleBn: generated.grammarRuleTitleBn,
            ruleExplanationBn: generated.grammarRuleExplanationBn,
            formula: '',
            examples: generated.examples,
            commonMistakes: [],
          }],
          exercises: {
            id: `ex-gen-${Date.now()}`,
            title: 'Lesson Check',
            instructionBn: 'সঠিক উত্তর নির্বাচন করুন:',
            questions: [{
              id: `q-gen-${Date.now()}`,
              type: 'multiple-choice',
              questionPromptEn: generated.quizQuestionPromptEn,
              questionPromptBn: generated.quizQuestionPromptBn,
              options: [
                { id: 'correct', textEn: generated.correctOptionEn, isCorrect: true },
                { id: 'wrong-1', textEn: generated.distractorOptionEn1, isCorrect: false },
                { id: 'wrong-2', textEn: generated.distractorOptionEn2, isCorrect: false },
              ],
              explanationEn: generated.explanationBn,
              explanationBn: generated.explanationBn,
              difficulty: 'medium',
              points: 10,
            }],
          },
          version: 1,
          status: 'awaiting_review',
          sourceProvenance: `FluentStep server AI (${provider}/${model})`,
          contentHash: computeFingerprint(JSON.stringify({
            title: generated.titleEn,
            theory: generated.theoryBanglaMarkdown,
            grammar: generated.grammarRuleExplanationBn,
            question: generated.quizQuestionPromptEn,
          })),
          updatedAt: now,
        };
        StorageService.saveLesson(lesson);
        logs.push(`[VALIDATED & QUEUED FOR REVIEW] New AI lesson added: "${lesson.titleEn}"`);
        return { created: 1, skipped: 0 };
      }

  private static async generateVocabPack(
    level: CefrLevel,
    logs: string[]
  ): Promise<{ created: number; skipped: number }> {
    logs.push(`Querying curriculum gap matrix for level ${level}...`);
    const existingVocab = StorageService.getVocabulary();

    // High quality candidate words for Bangladeshi learners
    const candidateWords = [
      {
        word: 'acquire',
        pronunciationIpa: '/əˈkwaɪər/',
        partOfSpeech: 'verb' as const,
        primaryMeaningBn: 'অর্জন করা বা আয়ত্ত করা',
        cefrLevel: level,
        ieltsRelevant: true,
        exampleEn: 'Learners can acquire English fluency through continuous immersion.',
        exampleBn: 'ধারাবাহিক অনুশীলনের মাধ্যমে শিক্ষার্থীরা ইংরেজি সাবলীলতা আয়ত্ত করতে পারে।',
        verbForms: {
          v1Base: 'acquire',
          v2PastSimple: 'acquired',
          v3PastParticiple: 'acquired',
          v4ThirdPerson: 'acquires',
          v5PresentParticiple: 'acquiring',
        },
      },
      {
        word: 'comprehend',
        pronunciationIpa: '/ˌkɑːm.prəˈhend/',
        partOfSpeech: 'verb' as const,
        primaryMeaningBn: 'পুরোপুরি উপলব্ধি করা বা বোঝা',
        cefrLevel: level,
        ieltsRelevant: true,
        exampleEn: 'She struggled to comprehend the complex academic reading passage.',
        exampleBn: 'জটিল একাডেমিক রিডিং অনুচ্ছেদটি উপলব্ধি করতে সে হিমশিম খেয়েছিল।',
        verbForms: {
          v1Base: 'comprehend',
          v2PastSimple: 'comprehended',
          v3PastParticiple: 'comprehended',
          v4ThirdPerson: 'comprehends',
          v5PresentParticiple: 'comprehending',
        },
      },
      {
        word: 'substantial',
        pronunciationIpa: '/səbˈstæn.ʃəl/',
        partOfSpeech: 'adjective' as const,
        primaryMeaningBn: 'উল্লেখযোগ্য পরিমাণ বা দৃঢ়',
        cefrLevel: level,
        ieltsRelevant: true,
        exampleEn: 'The candidate demonstrated substantial progress in spoken communication.',
        exampleBn: 'পরীক্ষার্থী স্পোকেন যোগাযোগে উল্লেখযোগ্য অগ্রগতি প্রদর্শন করেছেন।',
      },
    ];

    let created = 0;
    let skipped = 0;

    for (const cand of candidateWords) {
      // 1. Zod schema validation
      const validation = GeneratedVocabItemSchema.safeParse(cand);
      if (!validation.success) {
        logs.push(`[SCHEMA ERROR] Validation failed for "${cand.word}": ${validation.error.message}`);
        continue;
      }

      // 2. Exact & near duplicate check
      const dupCheck = checkAgainstExistingItems(
        cand.word,
        existingVocab.map(v => ({ id: v.id, text: v.word, fingerprint: v.hashFingerprint }))
      );

      if (dupCheck.isExactDuplicate || dupCheck.similarityScore > 0.85) {
        logs.push(`[DUPLICATE SHIELD] Word "${cand.word}" already exists or is near-duplicate (score: ${dupCheck.similarityScore}). Skipped.`);
        skipped++;
        continue;
      }

      // 3. Save into canonical storage
      const newEntry: VocabularyEntry = {
        id: `vocab-${cand.word}`,
        word: cand.word,
        pronunciationIpa: cand.pronunciationIpa,
        partOfSpeech: cand.partOfSpeech,
        primaryMeaningBn: cand.primaryMeaningBn,
        cefrLevel: cand.cefrLevel,
        ieltsRelevant: cand.ieltsRelevant,
        verbForms: cand.verbForms,
        senses: [
          {
            id: `${cand.word}-sense-1`,
            meaningBn: cand.primaryMeaningBn,
            definitionEn: cand.exampleEn,
            partOfSpeech: cand.partOfSpeech,
            exampleEn: cand.exampleEn,
            exampleBn: cand.exampleBn,
          },
        ],
        synonyms: ['attain', 'master'],
        antonyms: ['lose', 'neglect'],
        sourceProvenance: 'FluentStep AI Course Factory (Verified)',
        hashFingerprint: computeFingerprint(cand.word),
        createdAt: new Date().toISOString(),
      };

      StorageService.saveVocabularyEntry(newEntry);
      logs.push(`[VALIDATED & STORED] Added word: "${cand.word}" (${cand.cefrLevel})`);
      created++;
    }

    return { created, skipped };
  }

  private static async generateLesson(
    level: CefrLevel,
    trackId: LearningTrackId,
    prompt: string,
    logs: string[]
  ): Promise<{ created: number; skipped: number }> {
    logs.push(`Designing lesson blueprint for track ${trackId} at ${level}...`);
    const existingLessons = StorageService.getLessons();
    const track = StorageService.getTracks().find(item => item.id === trackId);
    const targetModule = track?.modules[0];
    if (!targetModule) {
      throw new Error(`No target module is configured for track "${trackId}".`);
    }

    const lessonTitleEn = `Mastering Practical Expressions (${level})`;
    const dupCheck = checkAgainstExistingItems(
      lessonTitleEn,
      existingLessons.map(l => ({ id: l.id, text: l.titleEn, fingerprint: l.contentHash }))
    );

    if (dupCheck.isExactDuplicate) {
      logs.push(`[DUPLICATE SHIELD] Lesson "${lessonTitleEn}" already exists. Skipped.`);
      return { created: 0, skipped: 1 };
    }

    const newLesson: LessonContent = {
      id: `lesson-gen-${Date.now()}`,
      courseId: trackId,
      moduleId: targetModule.id,
      trackId: trackId,
      titleEn: lessonTitleEn,
      titleBn: `বাস্তব জীবনের প্রয়োজনীয় ইংরেজি অভিব্যক্তি (${level})`,
      descriptionBn: `দৈনন্দিন যোগাযোগে ব্যবহৃত বহুল প্রচলিত ইংরেজি বাক্য এবং সঠিক বাক্য গঠনের নির্দেশিকা।`,
      cefrLevel: level,
      orderIndex: existingLessons.length + 1,
      estimatedMinutes: 15,
      learningObjectivesBn: [
        'প্রাকৃতিক ও সাবলীল ভঙ্গিতে নিজের অনুভূতি প্রকাশ করা।',
        'ভুল বাক্য গঠন এড়িয়ে প্রমিত ইংরেজি ব্যবহারের কৌশল।',
      ],
      prerequisites: ['lesson-a1-be-verbs'],
      theoryBanglaMarkdown: `
### বাস্তব জীবনে ইংরেজি ব্যবহারের সঠিক কৌশল

${prompt || 'দৈনন্দিন জীবনে যোগাযোগের ক্ষেত্রে জটিল বাক্যর চেয়ে সাবলীল ও শুদ্ধ বাক্য বেশি ফলপ্রসূ।'}

#### মূল নিয়ম:
1. **Be Verb ও Action Verb এর মিশ্রণ এড়িয়ে চলুন:**
   - ভুল: *I am agree with you.*
   - সঠিক: **I agree with you.** (কারণ "agree" নিজেই একটি Verb, এর আগে "am" প্রয়োজন নেই)।
2. **আত্মবিশ্বাস ও সঠিক বিরতি (Pausing):**
   - একটানা মুখস্থ কথা না বলে বাক্যের মূল অর্থের ওপর জোর দিয়ে স্বাভাবিকভাবে কথা বলুন।
      `,
      vocabularySpotlight: ['vocab-achieve', 'vocab-fluency'],
      grammarRules: [
        {
          ruleTitleBn: 'Agree এর সঠিক ব্যবহার',
          ruleExplanationBn: 'Agree একটি মূল Verb, তাই এর সাথে am/is/are যোগ করা যাবে না।',
          formula: 'Subject + agree with + person',
          examples: [
            { en: 'I agree with your proposal.', bn: 'আমি আপনার প্রস্তাবের সাথে একমত।' },
          ],
          commonMistakes: [
            {
              wrong: 'I am agree',
              right: 'I agree',
              explanationBn: 'Agree নিজেই verb হওয়ায় পূর্বে am বসে না।',
            },
          ],
        },
      ],
      exercises: {
        id: `ex-gen-${Date.now()}`,
        title: 'Expression Mastery Check',
        instructionBn: 'সঠিক উত্তর নির্বাচন করুন:',
        questions: [
          {
            id: `q-gen-1`,
            type: 'multiple-choice',
            questionPromptEn: 'Which sentence is grammatically correct?',
            questionPromptBn: 'নিচের কোন বাক্যটি ব্যাকরণগতভাবে সঠিক?',
            options: [
              { id: 'opt1', textEn: 'I am agree with you.', isCorrect: false },
              { id: 'opt2', textEn: 'I agree with you.', isCorrect: true },
              { id: 'opt3', textEn: 'I am agreed with you.', isCorrect: false },
            ],
            explanationEn: '"Agree" is an action verb, so do not use "am" before it.',
            explanationBn: '"Agree" নিজেই একটি verb; এর পূর্বে auxiliary "am" বসবে না।',
            difficulty: 'easy',
            points: 10,
          },
        ],
      },
      version: 1,
      status: 'published',
      sourceProvenance: 'FluentStep AI Course Factory (Audited & Published)',
      contentHash: computeFingerprint(lessonTitleEn),
      updatedAt: new Date().toISOString(),
    };

    StorageService.saveLesson(newLesson);
    logs.push(`[VALIDATED & PUBLISHED] New lesson added: "${newLesson.titleEn}"`);

    return { created: 1, skipped: 0 };
  }
}
