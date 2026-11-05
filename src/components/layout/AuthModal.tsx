import React, { useState } from 'react';
import {
  UserCheck,
  ShieldCheck,
  Award,
  Sparkles,
  Lock,
  Mail,
  User,
  Check,
} from 'lucide-react';
import { UserProfile, CefrLevel } from '../../types';
import { getAuthenticatedProfile, isSupabaseConfigured, resendConfirmationEmail, sendPasswordResetEmail, supabase, updatePassword } from '../../lib/supabase';
import { StorageService } from '../../lib/storage';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onSignOut: () => Promise<void>;
  onUserChanged: (u: UserProfile) => void;
  initialMode?: 'login' | 'register' | 'reset';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSignOut,
  onUserChanged,
  initialMode = 'login',
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetLevel, setTargetLevel] = useState<CefrLevel>('B2');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMessage(null);
    }
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    if (mode === 'forgot') {
      if (!email.trim()) {
        setErrorMessage('আপনার অ্যাকাউন্টের ইমেইল দিন।');
        return;
      }
      setIsSubmitting(true);
      try {
        await sendPasswordResetEmail(email.trim());
        setErrorMessage('পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে।');
      } catch (error: unknown) {
        setErrorMessage(error instanceof Error ? error.message : 'পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি।');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    if (mode === 'reset') {
      if (password.length < 8) {
        setErrorMessage('নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
        return;
      }
      setIsSubmitting(true);
      try {
        await updatePassword(password);
        setErrorMessage('পাসওয়ার্ড পরিবর্তন হয়েছে।');
        setPassword('');
        setMode('login');
        window.history.replaceState({}, '', `${window.location.pathname}#landing`);
      } catch (error: unknown) {
        setErrorMessage(error instanceof Error ? error.message : 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    if (!email.trim() || password.length < 8 || (mode === 'register' && !name.trim())) {
      setErrorMessage('ইমেইল দিন এবং কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড ব্যবহার করুন।');
      return;
    }
    if (mode === 'register' && !StorageService.getSettings().allowRegistration) {
      setErrorMessage('নতুন নিবন্ধন বর্তমানে administrator দ্বারা বন্ধ করা হয়েছে।');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      setIsSubmitting(true);
      try {
        const result = mode === 'login'
          ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
          : await supabase.auth.signUp({
              email: email.trim(),
              password,
              options: { data: { full_name: name.trim(), target_level: targetLevel } },
            });

        if (result.error) {
          setErrorMessage(result.error.message);
          return;
        }

        const profile = await getAuthenticatedProfile();
        if (profile) {
          onUserChanged(profile);
          onClose();
        } else {
          setErrorMessage('নিবন্ধন সম্পন্ন হয়েছে। ইমেইল যাচাই করে আবার প্রবেশ করুন।');
        }
      } catch (error: unknown) {
        setErrorMessage(error instanceof Error ? error.message : 'অথেনটিকেশন ব্যর্থ হয়েছে।');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setErrorMessage('Supabase authentication is not configured. Configure the production environment before signing in.');
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setErrorMessage(null);
    try {
      await onSignOut();
      onClose();
    } catch (error: unknown) {
      setErrorMessage(error instanceof Error ? error.message : 'সাইন আউট ব্যর্থ হয়েছে।');
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="mx-auto mt-[5vh] max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 id="auth-modal-title" className="text-xl font-bold text-slate-900">
              {mode === 'login' ? 'অ্যাকাউন্টে প্রবেশ করুন' : mode === 'register' ? 'নতুন শিক্ষার্থী নিবন্ধন' : mode === 'forgot' ? 'পাসওয়ার্ড পুনরুদ্ধার' : 'নতুন পাসওয়ার্ড সেট করুন'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              FluentStep BD অথেনটিকেশন ও প্রোফাইল নির্বাচন
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close authentication dialog" className="text-slate-400 hover:text-slate-600 font-bold">
            ✕
          </button>
        </div>

        {errorMessage && (
          <div role="status" className={`rounded-xl border p-3 text-xs font-semibold ${
            errorMessage.includes('পাঠানো হয়েছে') || errorMessage.includes('পরিবর্তন হয়েছে')
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}>
            {errorMessage}
          </div>
        )}

        {currentUser.id && mode !== 'reset' && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-sm font-bold text-slate-900">{currentUser.name || 'FluentStep learner'}</div>
            <div className="mt-1 text-xs text-slate-500">{currentUser.email}</div>
            <div className="mt-2 text-[11px] font-semibold text-emerald-700">Role: {currentUser.role}</div>
          </div>
        )}

        <form onSubmit={handleRegisterSubmit} className="space-y-3 pt-1">
          {mode === 'register' && (
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">আপনার পূর্ণ নাম:</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Tanvir Chowdhury"
              className="w-full px-3 py-2 border rounded-xl text-xs font-semibold"
            />
          </div>
          )}

          {mode !== 'reset' && <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">ইমেইল ঠিকানা:</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete={mode === 'login' ? 'email' : 'email'}
              placeholder="e.g. tanvir@gmail.com"
              className="w-full px-3 py-2 border rounded-xl text-xs font-semibold"
            />
          </div>
          }

          {mode !== 'forgot' && <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">পাসওয়ার্ড:</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="কমপক্ষে ৮ অক্ষর"
              className="w-full px-3 py-2 border rounded-xl text-xs font-semibold"
            />
          </div>}

          {mode === 'register' && <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">টার্গেট স্তর (Target Goal):</label>
            <select
              value={targetLevel}
              onChange={e => setTargetLevel(e.target.value as any)}
              className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white"
            >
              <option value="A1">A1 — প্রাথমিক বাক্য গঠন</option>
              <option value="A2">A2 — প্রাত্যহিক কথপোকথন</option>
              <option value="B1">B1 — মধ্যবর্তী সাবলীলতা</option>
              <option value="B2">B2 — আইইএলটিএস ব্যান্ড ৬.৫-৭.৫</option>
            </select>
          </div>}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'অনুগ্রহ করে অপেক্ষা করুন...' : mode === 'login' ? 'অ্যাকাউন্টে প্রবেশ করুন' : mode === 'register' ? 'প্রোফাইল তৈরি করুন ও শুরু করুন' : mode === 'forgot' ? 'রিসেট লিংক পাঠান' : 'পাসওয়ার্ড আপডেট করুন'}
            </button>
          </div>
        </form>
        {mode === 'login' && (
          <button type="button" onClick={() => setMode('forgot')} className="w-full text-xs font-semibold text-slate-600 hover:text-emerald-700">
            পাসওয়ার্ড ভুলে গেছেন?
          </button>
        )}
        {errorMessage?.includes('ইমেইল যাচাই') && (
          <button
            type="button"
            onClick={async () => {
              try {
                await resendConfirmationEmail(email.trim());
                setErrorMessage('নতুন যাচাই ইমেইল পাঠানো হয়েছে।');
              } catch (error: unknown) {
                setErrorMessage(error instanceof Error ? error.message : 'যাচাই ইমেইল পাঠানো যায়নি।');
              }
            }}
            className="w-full text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            যাচাই ইমেইল আবার পাঠান
          </button>
        )}
        {isSupabaseConfigured && currentUser.id && (
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="w-full rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSigningOut ? 'সাইন আউট হচ্ছে...' : 'সাইন আউট'}
          </button>
        )}
        {mode === 'login' && (
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMessage(null);
            }}
            className="w-full text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            নতুন অ্যাকাউন্ট তৈরি করুন
          </button>
        )}
        {mode === 'forgot' && (
          <button type="button" onClick={() => { setMode('login'); setErrorMessage(null); }} className="w-full text-xs font-semibold text-emerald-700 hover:text-emerald-800">
            লগইনে ফিরে যান
          </button>
        )}
        {mode === 'register' && (
          <button type="button" onClick={() => { setMode('login'); setErrorMessage(null); }} className="w-full text-xs font-semibold text-emerald-700 hover:text-emerald-800">
            আগের অ্যাকাউন্টে প্রবেশ করুন
          </button>
        )}
      </div>
    </div>
  );
};
