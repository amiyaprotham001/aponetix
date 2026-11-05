import { supabase } from './supabase';
import type { AiProviderConfig } from '../types';

export interface AiGenerationRequest {
  provider: 'gemini' | 'groq' | 'openrouter';
  model: string;
  prompt: string;
  maxTokens?: number;
}

async function getAccessToken(): Promise<string> {
  if (!supabase) throw new Error('Supabase authentication is required for server AI generation.');
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in as an administrator before using external AI generation.');
  return token;
}

export async function requestServerAi(request: AiGenerationRequest): Promise<string> {
  const token = await getAccessToken();
  const response = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + token,
    },
    body: JSON.stringify(request),
  });
  const payload = await response.json().catch(() => null) as { text?: string; error?: string } | null;
  if (!response.ok) throw new Error(payload?.error ?? `Server AI request failed with HTTP ${response.status}.`);
  if (!payload?.text) throw new Error('Server AI returned no generated text.');
  return payload.text;
}

export async function getServerProviderStatus(): Promise<Record<Exclude<AiProviderConfig['providerKey'], 'mock'>, boolean>> {
  const response = await fetch('/api/health', { cache: 'no-store' });
  if (!response.ok) throw new Error(`AI health check failed with HTTP ${response.status}.`);
  const payload = await response.json() as {
    aiProviders?: Record<Exclude<AiProviderConfig['providerKey'], 'mock'>, boolean>;
  };
  return payload.aiProviders ?? { gemini: false, groq: false, openrouter: false };
}

export async function verifyServerProvider(
  provider: Exclude<AiProviderConfig['providerKey'], 'mock'>,
  model: string,
): Promise<{ provider: string; model: string; verifiedAt: string }> {
  const token = await getAccessToken();
  const response = await fetch('/api/ai/providers/verify', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + token,
    },
    body: JSON.stringify({ provider, model }),
  });
  const payload = await response.json().catch(() => null) as {
    provider?: string;
    model?: string;
    verifiedAt?: string;
    error?: string;
  } | null;
  if (!response.ok) throw new Error(payload?.error ?? `Provider verification failed with HTTP ${response.status}.`);
  if (!payload?.provider || !payload.model || !payload.verifiedAt) {
    throw new Error('Provider verification returned an invalid response.');
  }
  return { provider: payload.provider, model: payload.model, verifiedAt: payload.verifiedAt };
}
