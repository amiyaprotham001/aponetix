import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { generateWithProvider, verifyProvider } from './server/aiGateway';
import { createAutoCourseFactory } from './server/autoCourseFactory';
import { evaluateQuizSubmission, QuestionSubmission } from './src/lib/scoring';

dotenv.config({ path: '.env.local' });
dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 3000);
const root = path.dirname(fileURLToPath(import.meta.url));
const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY
  ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  ?? process.env.VITE_SUPABASE_ANON_KEY;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
const aiRequestWindows = new Map<string, { startedAt: number; count: number }>();
const AI_WINDOW_MS = 60_000;
const AI_REQUESTS_PER_WINDOW = 20;
const autoCourseFactory = createAutoCourseFactory();
const privilegedSupabase = supabaseUrl && supabaseSecretKey
  ? createClient(supabaseUrl, supabaseSecretKey)
  : null;

app.disable('x-powered-by');
app.use((_request, response, next) => {
  response.setHeader('x-content-type-options', 'nosniff');
  response.setHeader('x-frame-options', 'DENY');
  response.setHeader('referrer-policy', 'no-referrer');
  response.setHeader('permissions-policy', 'camera=(), geolocation=(), microphone=(self)');
  next();
});
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_request, response) => {
  response.setHeader('cache-control', 'no-store');
  const ready = Boolean(supabaseUrl && supabaseKey && supabaseSecretKey);
  response.status(ready ? 200 : 503).json({
    status: ready ? 'ok' : 'misconfigured',
    supabaseConfigured: Boolean(supabaseUrl && supabaseKey),
    serverControlsConfigured: Boolean(supabaseSecretKey),
    aiProviders: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
    },
    autoCourseFactory: autoCourseFactory.enabled,
  });
});

app.get('/api/ai/providers', async (request, response) => {
  const userId = await requireAuthenticatedUser(request, response);
  if (!userId) return;
  response.json({
    providers: [
      { provider: 'gemini', configured: Boolean(process.env.GEMINI_API_KEY) },
      { provider: 'groq', configured: Boolean(process.env.GROQ_API_KEY) },
      { provider: 'openrouter', configured: Boolean(process.env.OPENROUTER_API_KEY) },
    ],
  });
});

app.post('/api/ai/providers/verify', async (request, response) => {
  const userId = await requireAuthenticatedUser(request, response);
  if (!userId) return;
  const requestedProvider = typeof request.body?.provider === 'string' ? request.body.provider : '';
  const blockedReason = assertServerConfiguration();
  if (blockedReason) {
    response.status(423).json({ error: blockedReason });
    return;
  }
  try {
    const result = await verifyProvider(request.body);
    response.json({ ...result, verifiedAt: new Date().toISOString() });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Provider verification failed.';
    const status = error instanceof DOMException && error.name === 'AbortError'
      ? 504
      : message.includes('AI provider returned') ? 502 : 400;
    response.status(status).json({ error: message });
  }
});

async function assertGenerationAllowed(provider: string): Promise<string | null> {
  const availability = assertServerConfiguration();
  if (availability) return availability;
  const client = createClient(supabaseUrl!, supabaseSecretKey!);
  const providerConfig = await client
    .from('ai_provider_configs')
    .select('enabled, max_daily_requests, used_requests_today')
    .eq('provider_key', provider)
    .maybeSingle();
  if (providerConfig.error) return 'Unable to verify AI provider settings.';
  if (!providerConfig.data) return 'This AI provider is not configured.';
  if (providerConfig.data.enabled === false) return 'This AI provider is disabled by an administrator.';
  if (providerConfig.data.used_requests_today >= providerConfig.data.max_daily_requests) {
    return 'This AI provider has reached its configured daily request limit.';
  }
  return null;
}

async function assertAiServiceAvailable(): Promise<string | null> {
  const configurationError = assertServerConfiguration();
  if (configurationError) return configurationError;
  const client = createClient(supabaseUrl!, supabaseSecretKey!);
  const settings = await client.from('site_settings').select('ai_generation_paused').eq('id', 'global').maybeSingle();
  if (settings.error) return 'Unable to verify AI generation settings.';
  if (settings.data?.ai_generation_paused) return 'AI generation is paused by an administrator.';
  return null;
}

function assertServerConfiguration(): string | null {
  if (!supabaseUrl || !supabaseKey || !supabaseSecretKey) {
    return 'Server privileged configuration is incomplete.';
  }
  return null;
}

async function requireLearner(
  request: Request,
  response: Response,
): Promise<{ authUserId: string; profileId: string } | null> {
  const authorization = request.header('authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!supabaseUrl || !supabaseKey) {
    response.status(503).json({ error: 'Server authentication is not configured.' });
    return null;
  }
  if (!token) {
    response.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  const client = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const { data: authData, error: authError } = await client.auth.getUser(token);
  if (authError || !authData.user) {
    response.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('id, role')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();
  if (profileError) {
    response.status(503).json({ error: 'Unable to verify learner profile.' });
    return null;
  }
  if (!profile || profile.role !== 'learner') {
    response.status(403).json({ error: 'Learner permission required.' });
    return null;
  }
  return { authUserId: authData.user.id, profileId: profile.id as string };
}

async function requireAuthenticatedUser(request: Request, response: Response): Promise<string | null> {
  const authorization = request.header('authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!supabaseUrl || !supabaseKey) {
    response.status(503).json({ error: 'Server authentication is not configured.' });
    return null;
  }
  if (!token) {
    response.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  const requestSupabase = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: 'Bearer ' + token } },
  });
  const { data, error } = await requestSupabase.auth.getUser(token);
  if (error || !data.user) {
    response.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  const { data: profile, error: profileError } = await requestSupabase
    .from('profiles')
    .select('role')
    .eq('auth_user_id', data.user.id)
    .maybeSingle();
  if (profileError) {
    response.status(503).json({ error: 'Unable to verify account permissions.' });
    return null;
  }
  if (!profile || !['admin', 'superadmin'].includes(profile.role)) {
    response.status(403).json({ error: 'Administrator permission required.' });
    return null;
  }
  return data.user.id;
}

app.post('/api/quiz/submit', async (request, response) => {
  const learner = await requireLearner(request, response);
  if (!learner) return;
  if (!privilegedSupabase) {
    response.status(503).json({ error: 'Server quiz scoring is not configured.' });
    return;
  }
  const lessonId = typeof request.body?.lessonId === 'string' ? request.body.lessonId : '';
  const submissions = request.body?.submissions as Record<string, QuestionSubmission> | undefined;
  if (!lessonId || !submissions || typeof submissions !== 'object' || Array.isArray(submissions)) {
    response.status(400).json({ error: 'lessonId and submissions are required.' });
    return;
  }
  const questionsResponse = await privilegedSupabase
    .from('questions')
    .select('id,type,question_prompt_en,question_prompt_bn,options,accepted_answers,explanation_en,explanation_bn,difficulty,points,lessons!inner(status)')
    .eq('lesson_id', lessonId)
    .eq('lessons.status', 'published');
  if (questionsResponse.error) {
    response.status(503).json({ error: 'Unable to load quiz answer key.' });
    return;
  }
  const questions = (questionsResponse.data ?? []).map(row => ({
    id: row.id,
    type: row.type,
    questionPromptEn: row.question_prompt_en,
    questionPromptBn: row.question_prompt_bn,
    options: row.options,
    acceptedAnswers: row.accepted_answers,
    explanationEn: row.explanation_en,
    explanationBn: row.explanation_bn,
    difficulty: row.difficulty,
    points: row.points,
  }));
  const result = evaluateQuizSubmission(questions, submissions, 70);
  const attempt = await privilegedSupabase.from('quiz_attempts').insert({
    user_id: learner.profileId,
    lesson_id: lessonId,
    score_percent: result.scorePercent,
    passed: result.isPassed,
    total_points: result.totalPoints,
    earned_points: result.earnedPoints,
  }).select('id').single();
  if (attempt.error) {
    response.status(503).json({ error: 'Quiz score could not be persisted.' });
    return;
  }
  const questionAttempts = result.questionResults.map(question => ({
    quiz_attempt_id: attempt.data.id,
    question_id: question.questionId,
    is_correct: question.isCorrect,
    earned_points: question.earnedPoints,
    max_points: question.maxPoints,
  }));
  const questionInsert = await privilegedSupabase.from('question_attempts').insert(questionAttempts);
  if (questionInsert.error) {
    await privilegedSupabase.from('quiz_attempts').delete().eq('id', attempt.data.id);
    response.status(503).json({ error: 'Question-level quiz result could not be persisted.' });
    return;
  }
  if (result.isPassed) {
    const progress = await privilegedSupabase.from('lesson_progress').upsert({
      user_id: learner.profileId,
      lesson_id: lessonId,
      status: 'completed',
      quiz_score_percent: result.scorePercent,
      completed_at: new Date().toISOString(),
      last_attempt_at: new Date().toISOString(),
    }, { onConflict: 'user_id,lesson_id' });
    if (progress.error) {
      response.status(503).json({ error: 'Quiz score saved, but lesson progress could not be updated.' });
      return;
    }
  }
  response.json(result);
});

app.post('/api/ai/generate', async (request, response) => {
  const userId = await requireAuthenticatedUser(request, response);
  if (!userId) return;
  const requestedProvider = typeof request.body?.provider === 'string' ? request.body.provider : '';
  const blockedReason = await assertGenerationAllowed(requestedProvider);
  if (blockedReason) {
    response.status(423).json({ error: blockedReason });
    return;
  }
  const quotaReserved = await reserveProviderRequest(requestedProvider);
  if (!quotaReserved) {
    response.status(429).json({ error: 'This AI provider has reached its configured daily request limit.' });
    return;
  }

  const now = Date.now();
  for (const [key, value] of aiRequestWindows) {
    if (now - value.startedAt >= AI_WINDOW_MS) aiRequestWindows.delete(key);
  }
  const window = aiRequestWindows.get(userId);
  if (!window || now - window.startedAt >= AI_WINDOW_MS) {
    aiRequestWindows.set(userId, { startedAt: now, count: 1 });
  } else {
    window.count += 1;
    if (window.count > AI_REQUESTS_PER_WINDOW) {
      response.setHeader('retry-after', '60');
      response.status(429).json({ error: 'AI request rate limit exceeded. Try again later.' });
      return;
    }
  }

  try {
    const result = await generateWithProvider(request.body);
    response.json({ ...result, userId });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'AI generation failed.';
    const status = error instanceof DOMException && error.name === 'AbortError'
      ? 504
      : error instanceof SyntaxError ? 400 : message.includes('AI provider returned') ? 502 : 400;
    response.status(status).json({ error: message });
  }
});

app.post('/api/admin/audit', async (request, response) => {
  const authUserId = await requireAuthenticatedUser(request, response);
  if (!authUserId || !privilegedSupabase) return;
  const action = typeof request.body?.action === 'string' ? request.body.action.trim() : '';
  const targetType = typeof request.body?.targetType === 'string' ? request.body.targetType.trim() : '';
  const targetId = typeof request.body?.targetId === 'string' ? request.body.targetId.trim() : '';
  const details = typeof request.body?.details === 'string' ? request.body.details.trim() : '';
  if (!action || action.length > 120 || !targetType || targetType.length > 120 || !targetId || targetId.length > 200 || details.length > 5000) {
    response.status(422).json({ error: 'Invalid audit log payload.' });
    return;
  }
  const { data: profile, error: profileError } = await privilegedSupabase
    .from('profiles')
    .select('id, email')
    .eq('auth_user_id', authUserId)
    .single();
  if (profileError || !profile) {
    response.status(503).json({ error: 'Administrator profile could not be resolved.' });
    return;
  }
  const { data, error } = await privilegedSupabase
    .from('admin_audit_logs')
    .insert({
      user_id: profile.id,
      user_email: profile.email,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
    })
    .select()
    .single();
  if (error) {
    response.status(503).json({ error: 'Audit log could not be persisted.' });
    return;
  }
  response.status(201).json(data);
});

app.get('/api/admin/users', async (request, response) => {
  const authUserId = await requireAuthenticatedUser(request, response);
  if (!authUserId || !privilegedSupabase) return;
  const { data, error } = await privilegedSupabase
    .from('profiles')
    .select('id,auth_user_id,email,full_name,role,target_level,current_level,created_at')
    .order('created_at', { ascending: false });
  if (error) {
    response.status(503).json({ error: 'Users could not be loaded.' });
    return;
  }
  response.json({ users: data });
});

app.patch('/api/admin/users/:profileId/role', async (request, response) => {
  const authUserId = await requireAuthenticatedUser(request, response);
  if (!authUserId || !privilegedSupabase) return;
  const profileId = request.params.profileId;
  const nextRole = request.body?.role;
  if (!/^[0-9a-f-]{36}$/i.test(profileId) || !['learner', 'instructor', 'admin', 'superadmin'].includes(nextRole)) {
    response.status(422).json({ error: 'Invalid profile or role.' });
    return;
  }
  const { data: actor, error: actorError } = await privilegedSupabase
    .from('profiles')
    .select('id,email,role')
    .eq('auth_user_id', authUserId)
    .single();
  if (actorError || !actor) {
    response.status(503).json({ error: 'Administrator profile could not be resolved.' });
    return;
  }
  if (nextRole === 'superadmin' && actor.role !== 'superadmin') {
    response.status(403).json({ error: 'Only a superadmin can grant superadmin access.' });
    return;
  }
  if (profileId === actor.id && nextRole !== actor.role) {
    response.status(409).json({ error: 'You cannot change your own administrator role.' });
    return;
  }
  const { data: target, error: targetError } = await privilegedSupabase
    .from('profiles')
    .select('id,email,role')
    .eq('id', profileId)
    .single();
  if (targetError || !target) {
    response.status(404).json({ error: 'Target user was not found.' });
    return;
  }
  if (target.role === 'superadmin' && actor.role !== 'superadmin') {
    response.status(403).json({ error: 'Only a superadmin can change a superadmin role.' });
    return;
  }
  const { data: updated, error: updateError } = await privilegedSupabase
    .from('profiles')
    .update({ role: nextRole })
    .eq('id', profileId)
    .select('id,auth_user_id,email,full_name,role,target_level,current_level,created_at')
    .single();
  if (updateError || !updated) {
    response.status(503).json({ error: 'User role could not be saved.' });
    return;
  }
  await privilegedSupabase.from('admin_audit_logs').insert({
    user_id: actor.id,
    user_email: actor.email,
    action: 'UPDATE_USER_ROLE',
    target_type: 'profile',
    target_id: profileId,
    details: `Role changed from ${target.role} to ${nextRole}.`,
  });
  response.json({ user: updated });
});

async function reserveProviderRequest(provider: string): Promise<boolean> {
  if (!privilegedSupabase) return false;
  const { data, error } = await privilegedSupabase.rpc('consume_ai_provider_request', {
    requested_provider_key: provider,
  });
  if (error) {
    console.error('AI provider quota reservation failed:', error.message);
    return false;
  }
  return data === true;
}

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found.' });
});

app.use(express.static(path.join(root, 'dist')));
app.get('*', (_request, response) => {
  response.sendFile(path.join(root, 'dist', 'index.html'));
});

app.use((error: unknown, _request: Request, response: Response, next: express.NextFunction) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  if (error instanceof SyntaxError) {
    response.status(400).json({ error: 'Request body must be valid JSON.' });
    return;
  }
  console.error('Unhandled server error:', error);
  response.status(500).json({ error: 'Internal server error.' });
});

app.listen(port, () => {
  console.log(`FluentStep server listening on port ${port}`);
  autoCourseFactory.start();
});
