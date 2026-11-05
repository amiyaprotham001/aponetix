import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { generateWithProvider } from './aiGateway';

const generatedVocabularySchema = z.array(z.object({
  word: z.string().min(1),
  pronunciationIpa: z.string().min(1),
  partOfSpeech: z.enum(['noun', 'verb', 'adjective', 'adverb', 'phrase', 'idiom']),
  primaryMeaningBn: z.string().min(2),
  exampleEn: z.string().min(5),
  exampleBn: z.string().min(5),
  cefrLevel: z.enum(['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  ieltsRelevant: z.boolean(),
})).min(1).max(5);
const generatedLessonSchema = z.object({
  titleEn: z.string().min(3),
  titleBn: z.string().min(3),
  descriptionBn: z.string().min(10),
  cefrLevel: z.enum(['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  estimatedMinutes: z.number().int().min(5).max(60),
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
  explanationEn: z.string().min(10),
  explanationBn: z.string().min(10),
});

const envBoolean = (name: string): boolean => process.env[name]?.toLowerCase() === 'true';
const envNumber = (name: string, fallback: number): number => {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const fingerprint = (value: string): string =>
  createHash('sha256').update(value.trim().toLowerCase()).digest('hex');

export interface AutoCourseFactory {
  enabled: boolean;
  start(): void;
  stop(): void;
}

export function createAutoCourseFactory(): AutoCourseFactory {
  const enabled = envBoolean('AUTO_COURSE_FACTORY_ENABLED');
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  const intervalMs = envNumber('AUTO_COURSE_FACTORY_INTERVAL_MS', 6 * 60 * 60 * 1000);
  const dailyLimit = Math.floor(envNumber('AUTO_COURSE_FACTORY_DAILY_LIMIT', 2));
  const providerValue = process.env.AUTO_COURSE_FACTORY_PROVIDER ?? 'gemini';
  const provider = ['gemini', 'groq', 'openrouter'].includes(providerValue)
    ? providerValue as 'gemini' | 'groq' | 'openrouter'
    : 'gemini';
  const task = process.env.AUTO_COURSE_FACTORY_TASK === 'generate_lesson'
    ? 'generate_lesson'
    : 'generate_vocab_pack';
  const model = process.env.AUTO_COURSE_FACTORY_MODEL ?? 'gemini-2.5-flash';
  let timer: ReturnType<typeof setInterval> | undefined;
  let running = false;

  const client: SupabaseClient | null = url && key ? createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) : null;

  async function runOnce(): Promise<void> {
    if (!enabled || !client || running) return;
    running = true;
    const day = new Date().toISOString().slice(0, 10);
    const idempotencyKey = `auto-${task}-${day}-${provider}`;
    let jobId: string | undefined;
    try {
      const settings = await client.from('site_settings').select('ai_generation_paused').eq('id', 'global').maybeSingle();
      if (settings.error) throw settings.error;
      if (settings.data?.ai_generation_paused) return;
      const providerConfig = await client.from('ai_provider_configs').select('enabled').eq('provider_key', provider).maybeSingle();
      if (providerConfig.error) throw providerConfig.error;
      if (providerConfig.data && providerConfig.data.enabled === false) return;
      const { count, error: countError } = await client
        .from('generation_jobs')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', `${day}T00:00:00.000Z`)
        .eq('status', 'completed');
      if (countError) throw countError;
      if ((count ?? 0) >= dailyLimit) return;

      const existingJob = await client.from('generation_jobs').select('id').eq('idempotency_key', idempotencyKey).maybeSingle();
      if (existingJob.error) throw existingJob.error;
      if (existingJob.data) return;

      jobId = `auto-${day}-${fingerprint(idempotencyKey).slice(0, 12)}`;
      const { error: jobError } = await client.from('generation_jobs').insert({
        id: jobId,
        idempotency_key: idempotencyKey,
        task_type: task,
        target_level: process.env.AUTO_COURSE_FACTORY_LEVEL ?? 'A1',
        target_track: process.env.AUTO_COURSE_FACTORY_TRACK ?? 'track-a-foundations',
        prompt_description: 'Generate a small, high-frequency English vocabulary pack for Bangladeshi learners.',
        status: 'running',
        provider_used: provider,
        model_used: model,
      });
      if (jobError) throw jobError;

      const level = process.env.AUTO_COURSE_FACTORY_LEVEL ?? 'A1';
      const response = await generateWithProvider({
        provider,
        model,
        maxTokens: 4096,
        prompt: task === 'generate_lesson'
          ? `Generate one safe English lesson for Bangladeshi ${level} learners.
Return only JSON with titleEn, titleBn, descriptionBn, cefrLevel, estimatedMinutes,
learningObjectivesBn, theoryBanglaMarkdown, grammarRuleTitleBn, grammarRuleExplanationBn,
examples (en,bn), quizQuestionPromptEn, quizQuestionPromptBn, correctOptionEn,
distractorOptionEn1, distractorOptionEn2, explanationEn, and explanationBn. No markdown wrapper.`
          : `Generate 1-5 useful ${level} English vocabulary items for Bangladeshi learners.
Return only a JSON array with word, pronunciationIpa, partOfSpeech, primaryMeaningBn,
exampleEn, exampleBn, cefrLevel, and ieltsRelevant. No markdown.`,
      });
      if (task === 'generate_lesson') {
        const generated = generatedLessonSchema.parse(JSON.parse(response.text));
        const { data: module, error: moduleError } = await client
          .from('modules')
          .select('id')
          .eq('course_id', process.env.AUTO_COURSE_FACTORY_TRACK ?? 'track-a-foundations')
          .order('order_index')
          .limit(1)
          .maybeSingle();
        if (moduleError) throw moduleError;
        if (!module) throw new Error('No target module exists for automatic lesson generation.');
        const contentHash = fingerprint(JSON.stringify(generated));
        const { data: duplicate, error: duplicateError } = await client
          .from('lessons')
          .select('id')
          .eq('content_hash', contentHash)
          .maybeSingle();
        if (duplicateError) throw duplicateError;
        let created = 0;
        if (!duplicate) {
          const lessonId = `lesson-ai-${contentHash.slice(0, 24)}`;
          const lessonInsert = await client.from('lessons').insert({
            id: lessonId,
            course_id: process.env.AUTO_COURSE_FACTORY_TRACK ?? 'track-a-foundations',
            module_id: module.id,
            title_en: generated.titleEn,
            title_bn: generated.titleBn,
            description_bn: generated.descriptionBn,
            cefr_level: generated.cefrLevel,
            order_index: Date.now(),
            estimated_minutes: generated.estimatedMinutes,
            learning_objectives_bn: generated.learningObjectivesBn,
            prerequisites: [],
            theory_bangla_markdown: generated.theoryBanglaMarkdown,
            grammar_rules: [{
              ruleTitleBn: generated.grammarRuleTitleBn,
              ruleExplanationBn: generated.grammarRuleExplanationBn,
              formula: '',
              examples: generated.examples,
              commonMistakes: [],
            }],
            vocabulary_spotlight: [],
            status: 'awaiting_review',
            content_hash: contentHash,
            version: 1,
          });
          if (lessonInsert.error) throw lessonInsert.error;
          const questionInsert = await client.from('questions').insert({
            id: `${lessonId}-question-1`,
            lesson_id: lessonId,
            type: 'multiple-choice',
            question_prompt_en: generated.quizQuestionPromptEn,
            question_prompt_bn: generated.quizQuestionPromptBn,
            options: [
              { id: 'correct', textEn: generated.correctOptionEn, isCorrect: true },
              { id: 'wrong-1', textEn: generated.distractorOptionEn1, isCorrect: false },
              { id: 'wrong-2', textEn: generated.distractorOptionEn2, isCorrect: false },
            ],
            explanation_en: generated.explanationEn,
            explanation_bn: generated.explanationBn,
            difficulty: 'medium',
            points: 10,
          });
          if (questionInsert.error) throw questionInsert.error;
          created = 1;
        }
        await client.from('generation_jobs').update({
          status: duplicate ? 'skipped_duplicate' : 'awaiting_review',
          items_generated_count: created,
          duplicates_skipped_count: duplicate ? 1 : 0,
          completed_at: new Date().toISOString(),
        }).eq('id', jobId);
        console.log(`[auto-course-factory] completed ${jobId}: lesson created=${created}`);
        return;
      }
      const candidates = generatedVocabularySchema.parse(JSON.parse(response.text));
      const { data: existing, error: existingError } = await client
        .from('vocabulary_entries')
        .select('word,hash_fingerprint');
      if (existingError) throw existingError;

      const rows = candidates
        .filter(item => !existing.some(row => row.hash_fingerprint === fingerprint(item.word)))
        .map(item => {
          const hash = fingerprint(item.word);
          return {
            id: `vocab-ai-${hash.slice(0, 24)}`,
            word: item.word,
            pronunciation_ipa: item.pronunciationIpa,
            part_of_speech: item.partOfSpeech,
            primary_meaning_bn: item.primaryMeaningBn,
            cefr_level: item.cefrLevel,
            ielts_relevant: item.ieltsRelevant,
            senses: [{
              id: `${hash}-sense-1`,
              meaningBn: item.primaryMeaningBn,
              definitionEn: item.exampleEn,
              partOfSpeech: item.partOfSpeech,
              exampleEn: item.exampleEn,
              exampleBn: item.exampleBn,
            }],
            synonyms: [],
            antonyms: [],
            source_provenance: `Scheduled server AI (${provider}/${model})`,
            hash_fingerprint: hash,
            created_at: new Date().toISOString(),
          };
        });
      if (rows.length > 0) {
        const { error } = await client.from('vocabulary_entries').upsert(rows, { onConflict: 'hash_fingerprint' });
        if (error) throw error;
      }
      await client.from('generation_jobs').update({
        status: 'completed',
        items_generated_count: rows.length,
        duplicates_skipped_count: candidates.length - rows.length,
        completed_at: new Date().toISOString(),
      }).eq('id', jobId);
      console.log(`[auto-course-factory] completed ${jobId}: ${rows.length} new vocabulary items`);
    } catch (error) {
      if (jobId && client) {
        const message = error instanceof Error ? error.message : 'Automatic generation failed.';
        await client.from('generation_jobs').update({
          status: 'failed',
          error_message: message.slice(0, 1000),
          completed_at: new Date().toISOString(),
        }).eq('id', jobId);
      }
      console.error('[auto-course-factory] failed:', error);
    } finally {
      running = false;
    }
  }

  return {
    enabled: Boolean(enabled && client),
    start() {
      if (!enabled) return;
      if (!client) {
        console.error('[auto-course-factory] enabled but SUPABASE_SECRET_KEY/SUPABASE_URL is missing');
        return;
      }
      void runOnce();
      timer = setInterval(() => void runOnce(), intervalMs);
      console.log(`[auto-course-factory] enabled; interval=${intervalMs}ms dailyLimit=${dailyLimit}`);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = undefined;
    },
  };
}
