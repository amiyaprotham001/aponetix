import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { UserProfile, UserRole } from '../types';

const runtimeEnv = (import.meta as ImportMeta & {
  env?: Record<string, string | undefined>;
}).env;
const supabaseUrl = runtimeEnv?.VITE_SUPABASE_URL;
const supabaseAnonKey =
  runtimeEnv?.VITE_SUPABASE_PUBLISHABLE_KEY ?? runtimeEnv?.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  target_level: UserProfile['targetLevel'];
  current_level: UserProfile['currentLevel'];
  goal: UserProfile['goal'];
  daily_target_minutes: number;
  streak_days: number;
  interface_language: UserProfile['interfaceLanguage'];
  created_at: string;
};

export function profileRowToUser(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    role: row.role,
    targetLevel: row.target_level,
    currentLevel: row.current_level,
    goal: row.goal,
    dailyTargetMinutes: row.daily_target_minutes,
    streakDays: row.streak_days,
    lastActiveDate: new Date().toISOString().split('T')[0],
    createdAt: row.created_at,
    interfaceLanguage: row.interface_language,
  };
}

export async function getAuthenticatedProfile(): Promise<UserProfile | null> {
  if (!supabase) return null;

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id,email,full_name,role,target_level,current_level,goal,daily_target_minutes,streak_days,interface_language,created_at')
    .eq('auth_user_id', userData.user.id)
    .maybeSingle();

  if (error) throw error;
  return data ? profileRowToUser(data as ProfileRow) : null;
}

export async function persistProfileUpdates(
  profileId: string,
  updates: Partial<Pick<UserProfile, 'name' | 'targetLevel' | 'currentLevel' | 'goal' | 'dailyTargetMinutes' | 'interfaceLanguage'>>
): Promise<void> {
  if (!supabase) return;

  const profileUpdate: Record<string, string | number> = {};
  if (updates.name !== undefined) profileUpdate.full_name = updates.name;
  if (updates.targetLevel !== undefined) profileUpdate.target_level = updates.targetLevel;
  if (updates.currentLevel !== undefined) profileUpdate.current_level = updates.currentLevel;
  if (updates.goal !== undefined) profileUpdate.goal = updates.goal;
  if (updates.dailyTargetMinutes !== undefined) profileUpdate.daily_target_minutes = updates.dailyTargetMinutes;
  if (updates.interfaceLanguage !== undefined) profileUpdate.interface_language = updates.interfaceLanguage;

  if (Object.keys(profileUpdate).length === 0) return;

  const { error } = await supabase
    .from('profiles')
    .update(profileUpdate)
    .eq('id', profileId);

  if (error) throw error;
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  if (!supabase) throw new Error('Supabase authentication is not configured.');
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/#auth-reset`,
  });
  if (error) throw error;
}

export async function resendConfirmationEmail(email: string): Promise<void> {
  if (!supabase) throw new Error('Supabase authentication is not configured.');
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw error;
}

export async function updatePassword(password: string): Promise<void> {
  if (!supabase) throw new Error('Supabase authentication is not configured.');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export function getSupabaseConfigurationError(): string | null {
  if (isSupabaseConfigured) return null;
  return 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to enable production authentication.';
}
