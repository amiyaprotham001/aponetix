import { z } from 'zod';

const requestSchema = z.object({
  provider: z.enum(['gemini', 'groq', 'openrouter']),
  model: z.string().min(1).max(160),
  prompt: z.string().min(1).max(50000),
  maxTokens: z.number().int().min(1).max(8192).default(2048),
});

export type AiGatewayRequest = z.infer<typeof requestSchema>;

export async function verifyProvider(input: unknown): Promise<{ provider: string; model: string }> {
  const request = requestSchema.pick({ provider: true, model: true }).parse(input);
  await generateWithProvider({
    provider: request.provider,
    model: request.model,
    prompt: 'Reply with exactly the word READY.',
    maxTokens: 8,
  });
  return request;
}

const env = (name: string): string | undefined => process.env[name];

async function requestWithTimeout(url: string, init: RequestInit, timeoutMs = 30000): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function readResponse(response: Response): Promise<unknown> {
  const body = await response.text();
  let parsed: unknown = body;
  try {
    parsed = JSON.parse(body);
  } catch {
    // Preserve non-JSON provider error text.
  }
  if (!response.ok) {
    const detail = typeof parsed === 'string' ? parsed : JSON.stringify(parsed);
    throw new Error(`AI provider returned ${response.status}: ${detail.slice(0, 500)}`);
  }
  return parsed;
}

export async function generateWithProvider(input: unknown): Promise<{ provider: string; model: string; text: string }> {
  const request = requestSchema.parse(input);

  if (request.provider === 'gemini') {
    const key = env('GEMINI_API_KEY');
    if (!key) throw new Error('GEMINI_API_KEY is not configured on the server.');
    const response = await requestWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(request.model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: request.prompt }] }],
          generationConfig: { maxOutputTokens: request.maxTokens },
        }),
      },
    );
    const data = await readResponse(response) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.map(part => part.text ?? '').join('').trim();
    if (!text) throw new Error('Gemini returned no generated text.');
    return { provider: request.provider, model: request.model, text };
  }

  const keyName = request.provider === 'groq' ? 'GROQ_API_KEY' : 'OPENROUTER_API_KEY';
  const key = env(keyName);
  if (!key) throw new Error(`${keyName} is not configured on the server.`);
  const url = request.provider === 'groq'
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://openrouter.ai/api/v1/chat/completions';
  const response = await requestWithTimeout(url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      ...(request.provider === 'openrouter' ? { 'HTTP-Referer': env('APP_URL') ?? 'http://localhost:3000' } : {}),
    },
    body: JSON.stringify({
      model: request.model,
      messages: [{ role: 'user', content: request.prompt }],
      max_tokens: request.maxTokens,
    }),
  });
  const data = await readResponse(response) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error(`${request.provider} returned no generated text.`);
  return { provider: request.provider, model: request.model, text };
}
