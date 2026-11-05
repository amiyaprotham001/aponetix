import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, LoaderCircle } from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { AuthModal } from './components/layout/AuthModal';
import { DEFAULT_USER, StorageService } from './lib/storage';
import { UserProfile, CourseTrack, LessonContent, VocabularyEntry, LessonProgress } from './types';
import { getAuthenticatedProfile, isSupabaseConfigured, signOut, supabase } from './lib/supabase';

function readRouteFromHash(): { tab: string; lessonId: string | null } {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('lesson/')) {
    try {
      return { tab: 'lesson', lessonId: decodeURIComponent(hash.slice('lesson/'.length)) };
    } catch {
      return { tab: 'not-found', lessonId: null };
    }
  }
  if (hash === 'auth-reset') return { tab: 'landing', lessonId: null };
  const validTabs = new Set([
    'landing',
    'dashboard',
    'courses',
    'grammar',
    'vocabulary',
    'sentence-lab',
    'listening',
    'reading',
    'writing',
    'ielts',
    'speaking',
    'srs',
    'notebook',
    'admin',
  ]);
  return { tab: validTabs.has(hash) ? hash : hash ? 'not-found' : 'landing', lessonId: null };
}

const LandingAndOnboarding = lazy(() => import('./components/views/LandingAndOnboarding').then(module => ({ default: module.LandingAndOnboarding })));
const CoursesView = lazy(() => import('./components/views/CoursesView').then(module => ({ default: module.CoursesView })));
const LessonPlayerView = lazy(() => import('./components/views/LessonPlayerView').then(module => ({ default: module.LessonPlayerView })));
const GrammarAcademyView = lazy(() => import('./components/views/GrammarAcademyView').then(module => ({ default: module.GrammarAcademyView })));
const VocabularyAcademyView = lazy(() => import('./components/views/VocabularyAcademyView').then(module => ({ default: module.VocabularyAcademyView })));
const SentenceLabView = lazy(() => import('./components/views/SentenceLabView').then(module => ({ default: module.SentenceLabView })));
const ListeningLabView = lazy(() => import('./components/views/ListeningLabView').then(module => ({ default: module.ListeningLabView })));
const ReadingAcademyView = lazy(() => import('./components/views/ReadingAcademyView').then(module => ({ default: module.ReadingAcademyView })));
const WritingAcademyView = lazy(() => import('./components/views/WritingAcademyView').then(module => ({ default: module.WritingAcademyView })));
const IeltsCenterView = lazy(() => import('./components/views/IeltsCenterView').then(module => ({ default: module.IeltsCenterView })));
const SpeakingPracticeView = lazy(() => import('./components/views/SpeakingPracticeView').then(module => ({ default: module.SpeakingPracticeView })));
const SrsReviewView = lazy(() => import('./components/views/SrsReviewView').then(module => ({ default: module.SrsReviewView })));
const NotebookView = lazy(() => import('./components/views/NotebookView').then(module => ({ default: module.NotebookView })));
const LearnerDashboardView = lazy(() => import('./components/views/LearnerDashboardView').then(module => ({ default: module.LearnerDashboardView })));
const AdminControlCenterView = lazy(() => import('./components/views/AdminControlCenterView').then(module => ({ default: module.AdminControlCenterView })));

function AppContent() {
  const [currentTab, setCurrentTab] = useState<string>(() => readRouteFromHash().tab);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(() => readRouteFromHash().lessonId);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register' | 'reset'>('login');
  const [isNavigating, setIsNavigating] = useState(false);

  // Core application state
  const [user, setUser] = useState<UserProfile>(() => StorageService.getUser());
  const [tracks, setTracks] = useState<CourseTrack[]>(() => StorageService.getTracks());
  const [lessons, setLessons] = useState<LessonContent[]>(() => StorageService.getLessons());
  const [vocabulary, setVocabulary] = useState<VocabularyEntry[]>(() => StorageService.getVocabulary());
  const [progressList, setProgressList] = useState<LessonProgress[]>(() => StorageService.getProgressList());
  const [dueCardsCount, setDueCardsCount] = useState<number>(() => StorageService.getDueSrsCards().length);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const handleRouteChange = () => {
      const route = readRouteFromHash();
      setCurrentTab(route.tab);
      setActiveLessonId(route.lessonId);
      setIsNavigating(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  const navigateTo = (tab: string, lessonId: string | null = null) => {
    const route = lessonId ? `lesson/${encodeURIComponent(lessonId)}` : tab;
    const currentRoute = window.location.hash.replace(/^#/, '');
    if (currentRoute === route) return;
    setIsNavigating(true);
    window.history.pushState({ fluentStepRoute: route }, '', `#${route}`);
    setCurrentTab(tab);
    setActiveLessonId(lessonId);
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.setTimeout(() => setIsNavigating(false), 180);
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let mounted = true;
    const clearAuthenticatedState = () => {
      StorageService.setAuthenticatedUser(DEFAULT_USER);
      setUser(DEFAULT_USER);
      setTracks(StorageService.getTracks());
      setLessons(StorageService.getLessons());
      setVocabulary(StorageService.getVocabulary());
      setProgressList(StorageService.getProgressList());
      setDueCardsCount(StorageService.getDueSrsCards().length);
    };
    getAuthenticatedProfile()
      .then(async profile => {
        if (mounted && profile) {
          StorageService.setAuthenticatedUser(profile);
          setUser(profile);
          try {
            await StorageService.syncAuthenticatedData(profile.id);
            if (mounted) {
              setTracks(StorageService.getTracks());
              setLessons(StorageService.getLessons());
              setVocabulary(StorageService.getVocabulary());
              setProgressList(StorageService.getProgressList());
              setDueCardsCount(StorageService.getDueSrsCards().length);
            }
          } catch (error) {
            console.error('Failed to synchronize authenticated data:', error);
            if (mounted) setSyncError('Cloud data could not be synchronized. Local changes are still available.');
          }
        }
        else if (mounted) {
          clearAuthenticatedState();
        }
      })
      .catch(error => {
        console.error('Failed to restore Supabase profile:', error);
        if (mounted) {
          clearAuthenticatedState();
          setSyncError('Your account session could not be restored. Please sign in again.');
        }
      });

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthInitialMode('reset');
        setIsAuthOpen(true);
      }
      getAuthenticatedProfile()
        .then(async profile => {
          if (mounted && profile) {
            StorageService.setAuthenticatedUser(profile);
            setUser(profile);
            try {
              await StorageService.syncAuthenticatedData(profile.id);
              if (mounted) {
                setTracks(StorageService.getTracks());
                setLessons(StorageService.getLessons());
                setVocabulary(StorageService.getVocabulary());
                setProgressList(StorageService.getProgressList());
                setDueCardsCount(StorageService.getDueSrsCards().length);
              }
            } catch (error) {
              console.error('Failed to synchronize authenticated data:', error);
              if (mounted) setSyncError('Cloud data could not be synchronized. Local changes are still available.');
            }
          } else if (mounted && event === 'SIGNED_OUT') {
            clearAuthenticatedState();
            navigateTo('landing');
          } else if (mounted) {
            clearAuthenticatedState();
            navigateTo('landing');
          }
        })
        .catch(error => {
          console.error('Failed to refresh Supabase profile:', error);
          if (mounted) {
            clearAuthenticatedState();
            setSyncError('Your account session could not be restored. Please sign in again.');
            navigateTo('landing');
          }
        });
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleSyncEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ status?: string; message?: string }>).detail;
      if (detail?.status === 'failed') {
        setSyncError(detail.message || 'Cloud synchronization failed.');
      } else if (detail?.status === 'synced') {
        setSyncError(null);
      }
    };
    window.addEventListener('fluentstep-sync', handleSyncEvent);
    return () => window.removeEventListener('fluentstep-sync', handleSyncEvent);
  }, []);

  const refreshAllState = () => {
    setUser(StorageService.getUser());
    setTracks(StorageService.getTracks());
    setLessons(StorageService.getLessons());
    setVocabulary(StorageService.getVocabulary());
    setProgressList(StorageService.getProgressList());
    setDueCardsCount(StorageService.getDueSrsCards().length);
  };

  const handleOpenLesson = (lessonId: string) => {
    navigateTo('lesson', lessonId);
  };

  const handleLessonCompleted = (lessonId: string, scorePercent: number) => {
    refreshAllState();
  };

  const handleToggleRole = () => {
    if (isSupabaseConfigured) return;
    const newRole = user.role === 'admin' ? 'learner' : 'admin';
    const updated = StorageService.setRole(newRole);
    setUser(updated);
  };

  const handleToggleLang = () => {
    const newLang = user.interfaceLanguage === 'bn' ? 'en' : 'bn';
    const updated = StorageService.updateUser({ interfaceLanguage: newLang });
    setUser(updated);
  };

  const handleSignOut = async () => {
    if (!isSupabaseConfigured) return;
    await signOut();
    const offlineUser = StorageService.setAuthenticatedUser(DEFAULT_USER);
    setUser(offlineUser);
    refreshAllState();
    navigateTo('landing');
  };

  if (!isSupabaseConfigured || !supabase) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16 text-center">
        <section className="mx-auto max-w-xl rounded-3xl border border-amber-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-black text-slate-900">FluentStep BD is not configured</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Production Supabase configuration is required. Add the public Supabase URL and publishable key,
            apply the migrations, then reload the application.
          </p>
        </section>
      </main>
    );
  }

  // Active Lesson lookup
  const activeLesson = activeLessonId ? StorageService.getLessonById(activeLessonId) : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-bengali">
      {syncError && (
        <div role="alert" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900">
          <span>{syncError}</span>
          <button type="button" className="ml-3 underline" onClick={() => setSyncError(null)}>
            বন্ধ করুন
          </button>
        </div>
      )}
      {/* Universal Top Navigation */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={tab => navigateTo(tab)}
        user={user}
        onToggleRole={handleToggleRole}
        onToggleLang={handleToggleLang}
        onOpenAuth={() => {
          setAuthInitialMode('login');
          setIsAuthOpen(true);
        }}
        dueCardsCount={dueCardsCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentTab !== 'landing' && (
          <button
            type="button"
            onClick={() => navigateTo(currentTab === 'lesson' ? 'courses' : 'landing')}
            className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {currentTab === 'lesson' ? 'কোর্সে ফিরে যান' : 'হোমে ফিরে যান'}
          </button>
        )}
        {isNavigating && (
          <div className="fixed inset-x-0 top-16 z-40 h-1 overflow-hidden bg-emerald-100" role="status" aria-label="পৃষ্ঠা লোড হচ্ছে">
            <div className="h-full w-1/3 animate-pulse bg-emerald-600" />
          </div>
        )}
        <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500" role="status"><LoaderCircle className="h-5 w-5 animate-spin" />লোড হচ্ছে...</div>}>
        {currentTab === 'landing' && (
          <LandingAndOnboarding
            user={user}
            onStartLearning={lessonId => {
              if (lessonId) {
                handleOpenLesson(lessonId);
              } else {
                navigateTo('courses');
              }
            }}
            onSelectTab={tab => navigateTo(tab)}
            onUserUpdated={u => setUser(u)}
          />
        )}

        {currentTab === 'dashboard' && (
          <LearnerDashboardView
            user={user}
            lessons={lessons}
            progressList={progressList}
            dueCards={StorageService.getDueSrsCards()}
            onNavigate={(tab, targetId) => {
              if (targetId && tab === 'courses') {
                handleOpenLesson(targetId);
              } else {
                navigateTo(tab);
              }
            }}
            onUserUpdated={u => setUser(u)}
          />
        )}

        {currentTab === 'courses' && (
          <CoursesView
            tracks={tracks}
            lessons={lessons}
            progressList={progressList}
            onOpenLesson={handleOpenLesson}
          />
        )}

        {currentTab === 'lesson' && activeLesson && (
          <LessonPlayerView
            lesson={activeLesson}
            onBack={() => navigateTo('courses')}
            onLessonCompleted={handleLessonCompleted}
          />
        )}

        {currentTab === 'grammar' && <GrammarAcademyView />}

        {currentTab === 'vocabulary' && (
          <VocabularyAcademyView
            vocabularyList={vocabulary}
            onVocabUpdated={refreshAllState}
          />
        )}

        {currentTab === 'sentence-lab' && <SentenceLabView />}

        {currentTab === 'listening' && <ListeningLabView />}

        {currentTab === 'reading' && <ReadingAcademyView />}

        {currentTab === 'writing' && <WritingAcademyView />}

        {currentTab === 'ielts' && <IeltsCenterView />}

        {currentTab === 'speaking' && <SpeakingPracticeView />}

        {currentTab === 'srs' && (
          <SrsReviewView onCardReviewed={refreshAllState} />
        )}

        {currentTab === 'notebook' && <NotebookView />}

        {currentTab === 'admin' && (
          user.role === 'admin' || user.role === 'superadmin' ? (
            <AdminControlCenterView />
          ) : (
            <section className="mx-auto max-w-2xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
              <h1 className="text-2xl font-black text-slate-900">Admin access required</h1>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                এই পৃষ্ঠাটি শুধুমাত্র অনুমোদিত প্রশাসকদের জন্য। আপনার অ্যাকাউন্টের অনুমতি পরিবর্তন হলে
                পুনরায় চেষ্টা করুন।
              </p>
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="mt-6 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                ড্যাশবোর্ডে ফিরে যান
              </button>
            </section>
          )
        )}
        {currentTab === 'not-found' && (
          <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-2xl font-black text-slate-900">Page not found</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              The requested page or lesson link is not available.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('landing')}
              className="mt-6 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              Go to home
            </button>
          </section>
        )}
        </Suspense>
      </main>

      {/* Universal Footer */}
      <Footer
        canManageData={user.role === 'admin' || user.role === 'superadmin'}
        onSelectTab={tab => navigateTo(tab)}
        onRefreshData={refreshAllState}
      />

      {/* Authentication & Profile Switcher Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        initialMode={authInitialMode}
        currentUser={user}
        onSignOut={handleSignOut}
        onUserChanged={u => {
          StorageService.setAuthenticatedUser(u);
          refreshAllState();
        }}
      />
    </div>
  );
}

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<React.PropsWithChildren, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected application error',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('Unhandled application error:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16 text-center">
        <section className="mx-auto max-w-lg rounded-3xl border border-rose-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-black text-slate-900">Something went wrong</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            অ্যাপ্লিকেশনে একটি অপ্রত্যাশিত সমস্যা হয়েছে। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।
          </p>
          <p className="mt-3 break-words text-xs text-slate-400">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            Reload application
          </button>
        </section>
      </main>
    );
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppContent />
    </AppErrorBoundary>
  );
}
