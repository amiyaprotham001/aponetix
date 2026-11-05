import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Cpu,
  Layers,
  Database,
  Users,
  Settings,
  Activity,
  Play,
  Pause,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Check,
  Server,
  FileText,
} from 'lucide-react';
import {
  AiProviderConfig,
  ContentGenerationJob,
  AdminAuditLog,
  SiteSettings,
  CefrLevel,
  LearningTrackId,
} from '../../types';
import { StorageService } from '../../lib/storage';
import { CourseFactoryEngine } from '../../lib/courseFactory';
import { checkAgainstExistingItems } from '../../lib/dedup';
import { syncSeedContent } from '../../lib/seedSync';
import { isSupabaseConfigured } from '../../lib/supabase';
import { AdminUserRecord, repository } from '../../lib/repository';
import { verifyServerProvider } from '../../lib/aiClient';

export const AdminControlCenterView: React.FC = () => {
  const [subTab, setSubTab] = useState<
    'overview' | 'providers' | 'factory' | 'duplicates' | 'content' | 'settings' | 'users' | 'audit'
  >('overview');
  const [providers, setProviders] = useState<AiProviderConfig[]>(() => StorageService.getAiProviders());
  const [jobs, setJobs] = useState<ContentGenerationJob[]>(() => StorageService.getGenerationJobs());
  const [settings, setSettings] = useState<SiteSettings>(() => StorageService.getSettings());
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>(() => StorageService.getAuditLogs());
  const [allLessons, setAllLessons] = useState(() => StorageService.getLessons());
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [updatingUserRole, setUpdatingUserRole] = useState<string | null>(null);
  const [lessonSearch, setLessonSearch] = useState('');
  const user = StorageService.getUser();

  useEffect(() => {
    if (!isSupabaseConfigured || !['admin', 'superadmin'].includes(user.role)) return;
    setIsLoadingControls(true);
    setIsLoadingUsers(true);
    void (async () => {
      const [providerResult, settingsResult, jobsResult, auditResult] = await Promise.all([
        repository.listAiProviders(),
        repository.getSiteSettings(),
        repository.listGenerationJobs(),
        repository.listAuditLogs(),
      ]);
      if (providerResult.error) throw new Error(`Provider controls could not be loaded: ${providerResult.error.message}`);
      if (settingsResult.error) throw new Error(`System settings could not be loaded: ${settingsResult.error.message}`);
      if (jobsResult.error) throw new Error(`Generation jobs could not be loaded: ${jobsResult.error.message}`);
      if (auditResult.error) throw new Error(`Audit logs could not be loaded: ${auditResult.error.message}`);
      if (providerResult.data.length > 0) {
        providerResult.data.forEach(provider => StorageService.updateAiProvider(provider.providerKey, provider));
      }
      if (settingsResult.data) {
        StorageService.updateSettings(settingsResult.data);
      }
      setJobs(jobsResult.data);
      setAuditLogs(auditResult.data);
      const usersResult = await repository.listAdminUsers();
      if (usersResult.error) throw new Error(`Users could not be loaded: ${usersResult.error.message}`);
      setAdminUsers(usersResult.data);
      reloadData();
    })().catch(error => {
      const message = error instanceof Error ? error.message : 'Unable to load administrator controls.';
      console.error('Loading server admin controls failed:', error);
      setActionErrorMsg(message);
    }).finally(() => {
      setIsLoadingControls(false);
      setIsLoadingUsers(false);
    });
  }, [user.role]);

  // Course Factory Form State
  const [targetLevel, setTargetLevel] = useState<CefrLevel>('B1');
  const [targetTrack, setTargetTrack] = useState<LearningTrackId>('track-b-beginner-comm');
  const [taskType, setTaskType] = useState<ContentGenerationJob['taskType']>('generate_vocab_pack');
  const [promptDescription, setPromptDescription] = useState('Expand high-frequency vocabulary for daily transport and market conversations.');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationLogs, setGenerationLogs] = useState<string[]>([]);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [actionErrorMsg, setActionErrorMsg] = useState<string | null>(null);
  const [isLoadingControls, setIsLoadingControls] = useState(false);
  const [isSyncingSeed, setIsSyncingSeed] = useState(false);
  const [verifyingProvider, setVerifyingProvider] = useState<string | null>(null);
  const [updatingProvider, setUpdatingProvider] = useState<string | null>(null);

  useEffect(() => {
    const handleSyncFailure = (event: Event) => {
      const detail = (event as CustomEvent<{ status?: string; message?: string }>).detail;
      if (detail?.status === 'failed' && detail.message) setActionErrorMsg(detail.message);
    };
    window.addEventListener('fluentstep-sync', handleSyncFailure);
    return () => window.removeEventListener('fluentstep-sync', handleSyncFailure);
  }, []);

  // Duplicate Scanner State
  const [duplicateScanResults, setDuplicateScanResults] = useState<{
    totalItems: number;
    exactMatches: number;
    suspectedNearMatches: number;
    details: string[];
  } | null>(null);

  const showSuccess = (msg: string) => {
    setActionErrorMsg(null);
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const showError = (error: unknown, fallback: string) => {
    const message = error instanceof Error ? error.message : fallback;
    setActionSuccessMsg(null);
    setActionErrorMsg(message);
    setGenerationLogs(prev => [...prev, `[ERROR] ${message}`]);
  };

  const reloadData = () => {
    setProviders(StorageService.getAiProviders());
    setJobs(StorageService.getGenerationJobs());
    setSettings(StorageService.getSettings());
    setAuditLogs(StorageService.getAuditLogs());
    setAllLessons(StorageService.getLessons());
  };

  // 1. Toggle AI Provider
  const handleToggleProvider = async (providerKey: string, currentEnabled: boolean) => {
    const provider = providers.find(item => item.providerKey === providerKey);
    if (!provider) {
      showError(new Error(`Provider ${providerKey} was not found.`), 'Provider not found.');
      return;
    }
    setUpdatingProvider(providerKey);
    try {
      const updatedProvider = { ...provider, enabled: !currentEnabled };
      const providerResult = await repository.upsertAiProvider(updatedProvider);
      if (providerResult.error) throw new Error(providerResult.error.message);
      if (!currentEnabled && providerKey !== 'mock') {
        const settingsResult = await repository.upsertSiteSettings({
          ...settings,
          activeAiProvider: providerKey as SiteSettings['activeAiProvider'],
        });
        if (settingsResult.error) throw new Error(settingsResult.error.message);
        StorageService.updateSettings({ activeAiProvider: providerKey as SiteSettings['activeAiProvider'] });
      }
      StorageService.updateAiProvider(providerKey, { enabled: !currentEnabled });
      reloadData();
      showSuccess(`Provider ${providerKey} status updated and saved.`);
    } catch (error: unknown) {
      showError(error, 'Provider configuration could not be saved.');
    } finally {
      setUpdatingProvider(null);
    }
  };

  const handleVerifyProvider = async (provider: AiProviderConfig) => {
    if (provider.providerKey === 'mock') return;
    setVerifyingProvider(provider.providerKey);
    try {
      const result = await verifyServerProvider(provider.providerKey, provider.preferredModel);
      const providerResult = await repository.upsertAiProvider({
        ...provider,
        healthState: 'healthy',
        lastHealthCheck: result.verifiedAt,
        lastErrorMessage: undefined,
      });
      if (providerResult.error) throw new Error(providerResult.error.message);
      StorageService.updateAiProvider(provider.providerKey, {
        healthState: 'healthy',
        lastHealthCheck: result.verifiedAt,
        lastErrorMessage: undefined,
      });
      reloadData();
      showSuccess(`${provider.name} verified successfully.`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Provider verification failed.';
      const offlineProviderResult = await repository.upsertAiProvider({
        ...provider,
        healthState: 'offline',
        lastHealthCheck: new Date().toISOString(),
        lastErrorMessage: message,
        enabled: false,
      });
      if (!offlineProviderResult.error) {
        StorageService.updateAiProvider(provider.providerKey, {
          healthState: 'offline',
          lastHealthCheck: new Date().toISOString(),
          lastErrorMessage: message,
          enabled: false,
        });
        reloadData();
      }
      showError(error, `[PROVIDER VERIFY ERROR] ${message}`);
    } finally {
      setVerifyingProvider(null);
    }
  };

  // 2. Toggle Global AI Pause
  const handleToggleAiPause = async () => {
    const newPauseState = !settings.aiGenerationPaused;
    try {
      const result = await repository.upsertSiteSettings({ ...settings, aiGenerationPaused: newPauseState });
      if (result.error) throw new Error(result.error.message);
      StorageService.updateSettings({ aiGenerationPaused: newPauseState });
      reloadData();
      showSuccess(newPauseState ? 'AI generation globally paused.' : 'AI generation resumed.');
    } catch (error: unknown) {
      showError(error, 'AI generation setting could not be saved.');
    }
  };

  const handleSyncSeedContent = async () => {
    setIsSyncingSeed(true);
    try {
      const summary = await syncSeedContent();
      showSuccess(
        `Production content synced: ${summary.lessons} lessons, ${summary.vocabulary} vocabulary items.`,
      );
    } catch (error: unknown) {
      showError(error, 'Content sync failed.');
    } finally {
      setIsSyncingSeed(false);
    }
  };

  const handleModerateLesson = async (lessonId: string, status: 'published' | 'archived') => {
    try {
      const result = await repository.updateLessonStatus(lessonId, status);
      if (result.error) throw new Error(result.error.message);
      StorageService.updateLessonStatus(lessonId, status);
      reloadData();
      showSuccess(status === 'published' ? 'Lesson published for learners.' : 'Lesson rejected and archived.');
    } catch (error: unknown) {
      showError(error, 'Lesson status could not be saved.');
    }
  };

  const handleUpdateSettings = async (updates: Partial<SiteSettings>, successMessage: string) => {
    try {
      const result = await repository.upsertSiteSettings({ ...settings, ...updates });
      if (result.error) throw new Error(result.error.message);
      StorageService.updateSettings(updates);
      reloadData();
      showSuccess(successMessage);
    } catch (error: unknown) {
      showError(error, 'System setting could not be saved.');
    }
  };

  const handleUpdateUserRole = async (profileId: string, role: AdminUserRecord['role']) => {
    setUpdatingUserRole(profileId);
    try {
      const result = await repository.updateAdminUserRole(profileId, role);
      if (result.error) throw new Error(result.error.message);
      setAdminUsers(current => current.map(item => item.id === profileId ? result.data : item));
      showSuccess('User role updated and audited successfully.');
    } catch (error: unknown) {
      showError(error, 'User role could not be updated.');
    } finally {
      setUpdatingUserRole(null);
    }
  };

  // 3. Trigger Course Factory Job
  const handleTriggerFactoryJob = async () => {
    const activeProvider = providers.find(provider =>
      provider.enabled && provider.providerKey !== 'mock' && provider.healthState === 'healthy'
    );
    if (settings.aiGenerationPaused) {
      showError(new Error('AI generation is paused in System Settings.'), 'AI generation is paused.');
      return;
    }
    if (!activeProvider) {
      showError(
        new Error('No verified AI provider is enabled. Open Providers, run “বাস্তব পরীক্ষা”, then enable a healthy provider.'),
        'No verified AI provider is ready.',
      );
      return;
    }
    if (!promptDescription.trim()) {
      showError(new Error('Describe the learning topic before starting a generation job.'), 'A topic description is required.');
      return;
    }

    setIsGenerating(true);
    setActionErrorMsg(null);
    setGenerationLogs([
      `Preflight passed: ${activeProvider.name} (${activeProvider.preferredModel}) is healthy and enabled.`,
      'Queuing new Course Factory job...',
    ]);

    try {
      const newJob = StorageService.createGenerationJob({
        taskType,
        targetLevel,
        targetTrack,
        promptDescription,
      });

      reloadData();
      setGenerationLogs(prev => [
        ...prev,
        `Job created with ID: ${newJob.id}`,
        'Calling the protected server AI gateway...',
        'Validating the generated response before saving...',
      ]);

      const result = await CourseFactoryEngine.runJob(newJob.id);
      setGenerationLogs(result.logs);
      reloadData();
      showSuccess(`Job completed: ${result.itemsCreatedCount} created, ${result.duplicatesSkippedCount} duplicates skipped. Review generated lessons before publishing.`);
    } catch (err: unknown) {
      showError(err, 'Course Factory job failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  // 4. Run Duplicate Audit Scan
  const handleRunDuplicateScan = () => {
    const vocab = StorageService.getVocabulary();
    const lessons = StorageService.getLessons();

    const details: string[] = [];
    let exactMatches = 0;
    let suspectedNearMatches = 0;

    // Check vocab pairs
    for (let i = 0; i < vocab.length; i++) {
      for (let j = i + 1; j < vocab.length; j++) {
        const vA = vocab[i];
        const vB = vocab[j];
        if (vA.hashFingerprint === vB.hashFingerprint) {
          exactMatches++;
          details.push(`[Exact Vocab Duplicate] "${vA.word}" matches "${vB.word}" (Fingerprint: ${vA.hashFingerprint})`);
        }
      }
    }

    // Check lesson titles
    for (let i = 0; i < lessons.length; i++) {
      for (let j = i + 1; j < lessons.length; j++) {
        const lA = lessons[i];
        const lB = lessons[j];
        const check = checkAgainstExistingItems(lA.titleEn, [{ id: lB.id, text: lB.titleEn, fingerprint: lB.contentHash }]);
        if (check.isExactDuplicate) {
          exactMatches++;
          details.push(`[Exact Lesson Duplicate] "${lA.titleEn}" matches "${lB.titleEn}"`);
        } else if (check.isNearDuplicate) {
          suspectedNearMatches++;
          details.push(`[Near Lesson Paraphrase] "${lA.titleEn}" ~ "${lB.titleEn}" (Similarity: ${check.similarityScore})`);
        }
      }
    }

    setDuplicateScanResults({
      totalItems: vocab.length + lessons.length,
      exactMatches,
      suspectedNearMatches,
      details,
    });
    StorageService.addAuditLog('DUPLICATE_SCAN', 'library', 'all', `Scanned ${vocab.length + lessons.length} items. Exact: ${exactMatches}, Near: ${suspectedNearMatches}`);
    reloadData();
  };

  // Metrics Calculation
  const totalLessons = StorageService.getLessons().length;
  const totalVocab = StorageService.getVocabulary().length;
  const completedJobsCount = jobs.filter(j => j.status === 'completed').length;
  const totalDuplicatesBlocked = jobs.reduce((acc, j) => acc + (j.duplicatesSkippedCount || 0), 0);
  const reviewLessons = allLessons.filter(lesson => lesson.status === 'awaiting_review');

  return (
    <div className="space-y-8 py-4">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-indigo-500/30 text-indigo-300 text-xs font-bold rounded-md flex items-center gap-1 border border-indigo-400/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Master Admin Control Center</span>
            </span>
            <span className="text-xs text-slate-400">Authorized: {user.email}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-english">
            FluentStep BD Master Operations
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            সম্পূর্ণ প্রশাসনিক নিয়ন্ত্রণ: AI Course Factory, প্রোভাইডার সেটিংস, ডুপ্লিকেট ফিল্টার ও অডিট লগ।
          </p>
        </div>

        {/* Global Pause Action */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSyncSeedContent}
            disabled={isSyncingSeed}
            className="flex items-center gap-2 rounded-xl bg-slate-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Database className="h-4 w-4" />
            <span>{isSyncingSeed ? 'Syncing content...' : 'Sync seed content'}</span>
          </button>
          <button
            onClick={handleToggleAiPause}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md ${
              settings.aiGenerationPaused
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-rose-600 hover:bg-rose-500 text-white'
            }`}
          >
            {settings.aiGenerationPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
            <span>{settings.aiGenerationPaused ? 'Resume AI Generation' : 'Pause All AI Generation'}</span>
          </button>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}
      {actionErrorMsg && (
        <div role="alert" className="p-3 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionErrorMsg}</span>
          <button type="button" className="ml-auto underline" onClick={() => setActionErrorMsg(null)}>
            বন্ধ করুন
          </button>
        </div>
      )}
      {isLoadingControls && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-600">
          সার্ভার কন্ট্রোল লোড হচ্ছে...
        </div>
      )}

      {/* Admin Subtabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-3 scrollbar-none">
        {[
          { id: 'overview', label: '📊 ড্যাশবোর্ড ওভারভিউ', icon: Activity },
          { id: 'providers', label: '⚡ প্রোভাইডার কন্ট্রোল', icon: Server },
          { id: 'factory', label: '🏭 AI Course Factory', icon: Cpu },
          { id: 'content', label: '📝 কন্টেন্ট রিভিউ', icon: FileText },
          { id: 'duplicates', label: '🛡️ ডুপ্লিকেট অডিট', icon: Database },
          { id: 'users', label: '👥 ইউজার ও রোল', icon: Users },
          { id: 'settings', label: '⚙️ সিস্টেম সেটিংস', icon: Settings },
          { id: 'audit', label: '📜 অডিট ট্রেইল', icon: FileText },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
              subTab === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 1. Main Dashboard Overview */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-bold text-slate-500">মোট পাঠ্যক্রম লেসন</div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">{totalLessons}</div>
              <div className="text-[11px] text-emerald-600 font-semibold mt-1">
                {StorageService.getLessons().filter(lesson => lesson.status === 'published').length} টি প্রকাশিত
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-bold text-slate-500">মোট শব্দভাণ্ডার (Vocabulary)</div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">{totalVocab}</div>
              <div className="text-[11px] text-slate-500 mt-1">৫টি ভার্ব ফর্মসহ সংজ্ঞায়িত</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-bold text-slate-500">সফল জেনারেশন জব</div>
              <div className="text-2xl sm:text-3xl font-black text-indigo-600 mt-1">{completedJobsCount}</div>
              <div className="text-[11px] text-slate-500 mt-1">কোর্স ফ্যাক্টরি পাইপলাইন</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs font-bold text-slate-500">ডুপ্লিকেট প্রতিরোধ সংখ্যা</div>
              <div className="text-2xl sm:text-3xl font-black text-amber-600 mt-1">{totalDuplicatesBlocked}</div>
              <div className="text-[11px] text-amber-700 font-semibold mt-1">অপ্রয়োজনীয় রো রোধ করা হয়েছে</div>
            </div>
          </div>

          {/* Provider Health Overview */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">সক্রিয় AI প্রোভাইডার স্বাস্থ্য ও অবস্থা</h3>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-md ${
                settings.aiGenerationPaused ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {settings.aiGenerationPaused ? 'Generation Paused' : 'Active Routing Ready'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {providers.map(p => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{p.name}</span>
                    <span className={`w-2 h-2 rounded-full ${p.enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">{p.preferredModel}</div>
                  <div className="text-[11px] text-slate-600">
                    দৈনিক ব্যবহার: {p.usedRequestsToday} / {p.maxDailyRequests}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. Provider Control Center */}
      {subTab === 'providers' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">AI প্রোভাইডার কনফিগারেশন ও ফলব্যাক রুলস</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                প্রতিটি মডেলের প্রায়োরিটি, দৈনিক বাজেট ও স্বাস্থ্য পর্যবেক্ষণ করুন। কোনো এপিআই কি ব্রাউজারে উন্মুক্ত করা হয় না।
              </p>
            </div>

            <div className="space-y-3">
              {providers.map(prov => (
                <div
                  key={prov.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900">{prov.name}</h4>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        prov.healthState === 'healthy' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {prov.healthState}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      Preferred Model: {prov.preferredModel} • Timeout: {prov.timeoutMs}ms
                    </div>
                    <div className="text-xs text-slate-600">
                      দৈনিক ব্যবহৃত রিকোয়েস্ট: <strong>{prov.usedRequestsToday}</strong> / {prov.maxDailyRequests}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start md:self-auto">
                    {prov.providerKey !== 'mock' && (
                      <button
                        type="button"
                        onClick={() => void handleVerifyProvider(prov)}
                        disabled={verifyingProvider === prov.providerKey}
                        className="px-4 py-2 rounded-xl text-xs font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                      >
                        {verifyingProvider === prov.providerKey ? 'যাচাই হচ্ছে...' : 'বাস্তব পরীক্ষা'}
                      </button>
                    )}
                    <button
                      onClick={() => handleToggleProvider(prov.providerKey, prov.enabled)}
                      disabled={updatingProvider === prov.providerKey || verifyingProvider === prov.providerKey}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                        prov.enabled
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {prov.enabled
                          ? 'নিষ্ক্রিয় করুন (Disable)'
                          : 'সক্রিয় করুন (Enable)'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. AI Course Factory Console */}
      {subTab === 'factory' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div>
              <h3 className="font-bold text-slate-900 text-base">স্বয়ংক্রিয় কোর্স ফ্যাক্টরি (Curriculum Expansion)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                শিক্ষকের জন্য ম্যানুয়ালি হাজারটা লেসন না লিখে সুনির্দিষ্ট সিলেবাস ও মানের Zod নিয়মে নতুন ব্যাচ জেনারেট করুন।
              </p>
            </div>

            <div className={`rounded-2xl border p-4 ${
              settings.aiGenerationPaused || !providers.some(provider => provider.enabled && provider.providerKey !== 'mock' && provider.healthState === 'healthy')
                ? 'border-amber-200 bg-amber-50'
                : 'border-emerald-200 bg-emerald-50'
            }`}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs font-black uppercase tracking-wide text-slate-700">Generation readiness</div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    {settings.aiGenerationPaused
                      ? 'Paused by administrator'
                      : providers.find(provider => provider.enabled && provider.providerKey !== 'mock' && provider.healthState === 'healthy')
                        ? `Ready via ${providers.find(provider => provider.enabled && provider.providerKey !== 'mock' && provider.healthState === 'healthy')?.name}`
                        : 'No verified provider is ready'}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {settings.aiGenerationPaused
                      ? 'Resume AI generation from the Settings tab.'
                      : 'Run a real provider test in the Providers tab before generating content.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('providers')}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-emerald-400 hover:text-emerald-700"
                >
                  Provider settings
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">লক্ষ্য পর্যায় (Target CEFR):</label>
                <select
                  value={targetLevel}
                  onChange={e => setTargetLevel(e.target.value as any)}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white"
                >
                  {['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'].map(lvl => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">কোর্স ট্র্যাক (Track):</label>
                <select
                  value={targetTrack}
                  onChange={e => setTargetTrack(e.target.value as any)}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white"
                >
                  <option value="track-a-foundations">Track A: English Foundations</option>
                  <option value="track-b-beginner-comm">Track B: Beginner Daily Communication</option>
                  <option value="track-c-elementary-grammar">Track C: Grammar Accuracy</option>
                  <option value="track-f-ielts-prep">Track F: IELTS Preparation</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">কন্টেন্ট ধরণ (Task Type):</label>
                <select
                  value={taskType}
                  onChange={e => setTaskType(e.target.value as any)}
                  className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white"
                >
                  <option value="generate_vocab_pack">ভোকাবুলারি প্যাক (V1-V5 Forms + Audio)</option>
                  <option value="generate_lesson">সম্পূর্ণ পাঠ্যক্রম লেসন (Theory + Quiz)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">পেডাগজিক্যাল প্রম্পট / টপিক নির্দেশিকা:</label>
              <input
                type="text"
                value={promptDescription}
                onChange={e => setPromptDescription(e.target.value)}
                placeholder="e.g. Focus on common workplace email vocabulary..."
                className="w-full px-3 py-2 border rounded-xl text-xs"
              />
            </div>

            <div className="flex items-center justify-end">
              <button
                disabled={
                  isGenerating ||
                  settings.aiGenerationPaused ||
                  !providers.some(provider => provider.enabled && provider.providerKey !== 'mock' && provider.healthState === 'healthy')
                }
                onClick={handleTriggerFactoryJob}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
              >
                {isGenerating ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                <span>{isGenerating ? 'জেনারেটিং ও ভ্যালিডেশন হচ্ছে...' : 'কোর্স ফ্যাক্টরি ব্যাচ শুরু করুন'}</span>
              </button>
              {settings.aiGenerationPaused && (
                <p className="mt-2 text-right text-xs font-semibold text-amber-700">Generation is paused in System Settings.</p>
              )}
            </div>

            {/* Live Output Logs */}
            {generationLogs.length > 0 && (
              <div className="p-4 bg-slate-950 text-emerald-400 font-mono text-xs rounded-xl space-y-1 max-h-48 overflow-y-auto">
                <div className="text-slate-400 font-bold mb-1">Console Execution Log:</div>
                {generationLogs.map((log, lIdx) => (
                  <div key={lIdx}>{log}</div>
                ))}
              </div>
            )}
          </div>

          {/* Past Jobs Table */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
            <h4 className="font-bold text-sm text-slate-900">সাম্প্রতিক কোর্স ফ্যাক্টরি জব হিস্ট্রি</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="p-2.5">জব আইডি</th>
                    <th className="p-2.5">টাস্ক</th>
                    <th className="p-2.5">লেভেল</th>
                    <th className="p-2.5">স্ট্যাটাস</th>
                    <th className="p-2.5">জেনারেটেড</th>
                    <th className="p-2.5">ডুপ্লিকেট বাদ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map(job => (
                    <tr key={job.id} className="hover:bg-slate-50/60">
                      <td className="p-2.5 font-mono text-[11px] text-slate-500">{job.id.substring(0, 16)}...</td>
                      <td className="p-2.5 font-bold text-slate-900 capitalize">{job.taskType.replace(/_/g, ' ')}</td>
                      <td className="p-2.5"><span className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-bold">{job.targetLevel}</span></td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          job.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {job.status}
                        </span>
                      </td>
                      <td className="p-2.5 font-bold text-emerald-700">{job.itemsGeneratedCount} টি</td>
                      <td className="p-2.5 text-amber-700">{job.duplicatesSkippedCount} টি</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'content' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <h3 className="font-bold text-slate-900 text-base">AI Content Review Queue</h3>
            <p className="text-xs text-slate-500 mt-1">
              AI-generated lessons are not visible to learners until an administrator reviews and publishes them.
            </p>
          </div>
          {reviewLessons.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              কোনো pending AI lesson নেই।
            </div>
          ) : (
            <div className="space-y-4">
              {reviewLessons.map(lesson => (
                <article key={lesson.id} className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-slate-900">{lesson.titleEn}</h4>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{lesson.cefrLevel} · awaiting review</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-700">{lesson.titleBn}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{lesson.descriptionBn}</p>
                      <p className="mt-2 text-xs text-slate-500">{lesson.exercises.questions.length} quiz question · {lesson.estimatedMinutes} মিনিট</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => void handleModerateLesson(lesson.id, 'published')}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModerateLesson(lesson.id, 'archived')}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Duplicate & Data Integrity Console */}
      {subTab === 'duplicates' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">ডুপ্লিকেট ও ডাটা ইন্টিগ্রিটি অডিট কনসোল</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ক্যানোনিকাল হ্যাশ ও টোকেন সাদৃশ্যের (Token Overlap) মাধ্যমে ডেটাবেসে পুনরাবৃত্তিমূলক কন্টেন্ট খুঁজুন।
                </p>
              </div>
              <button
                onClick={handleRunDuplicateScan}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>সম্পূর্ণ লাইব্রেরি স্ক্যান করুন</span>
              </button>
            </div>

            {duplicateScanResults && (
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-4 text-xs font-bold text-slate-700">
                  <span>স্ক্যান করা মোট উপাদান: {duplicateScanResults.totalItems} টি</span>
                  <span className="text-emerald-700">হুবহু ডুপ্লিকেট: {duplicateScanResults.exactMatches}</span>
                  <span className="text-amber-700">সম্ভাব্য নিকট-ডুপ্লিকেট: {duplicateScanResults.suspectedNearMatches}</span>
                </div>

                {duplicateScanResults.details.length > 0 ? (
                  <div className="space-y-1 max-h-48 overflow-y-auto text-xs font-mono text-slate-700 bg-white p-3 rounded-xl border">
                    {duplicateScanResults.details.map((d, idx) => (
                      <div key={idx}>{d}</div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-emerald-700 font-bold flex items-center gap-1.5 pt-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>কোনো অনাকাঙ্ক্ষিত ডুপ্লিকেট পাওয়া যায়নি। লাইব্রেরি ১০০% সুসংহত।</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. User & Role Management */}
      {subTab === 'users' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-base">ব্যবহারকারী ও রোল ম্যানেজমেন্ট (RBAC)</h3>
            <p className="text-xs text-slate-500">
              Role changes are server-authorized, audited, and protected against self-demotion and unauthorized superadmin grants.
            </p>
            {isLoadingUsers ? (
              <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Loading authoritative users...</div>
            ) : adminUsers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No users found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr><th className="p-3">User</th><th className="p-3">Level</th><th className="p-3">Role</th><th className="p-3">Created</th></tr>
                  </thead>
                  <tbody>
                    {adminUsers.map(adminUser => (
                      <tr key={adminUser.id} className="border-b border-slate-100">
                        <td className="p-3"><strong>{adminUser.fullName}</strong><div className="text-slate-500">{adminUser.email}</div></td>
                        <td className="p-3 text-slate-600">{adminUser.currentLevel} → {adminUser.targetLevel}</td>
                        <td className="p-3">
                          <select
                            value={adminUser.role}
                            disabled={updatingUserRole === adminUser.id || adminUser.id === user.id}
                            onChange={event => void handleUpdateUserRole(adminUser.id, event.target.value as AdminUserRecord['role'])}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold disabled:cursor-not-allowed disabled:bg-slate-100"
                            aria-label={`Role for ${adminUser.email}`}
                          >
                            <option value="learner">learner</option>
                            <option value="instructor">instructor</option>
                            <option value="admin">admin</option>
                            {user.role === 'superadmin' && <option value="superadmin">superadmin</option>}
                          </select>
                        </td>
                        <td className="p-3 text-slate-500">{new Date(adminUser.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'settings' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="font-bold text-slate-900">সিস্টেম সেটিংস</h3>
            <p className="mt-1 text-xs text-slate-500">
              পরিবর্তনগুলো server-side Supabase settings-এ সংরক্ষিত হবে।
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 text-sm">
                <span>
                  <strong className="block text-slate-900">Maintenance mode</strong>
                  <span className="text-xs text-slate-500">Learner access temporarily restrict করুন।</span>
                </span>
                <input
                  type="checkbox"
                  checked={settings.maintenanceMode}
                  onChange={event => void handleUpdateSettings({ maintenanceMode: event.target.checked }, 'Maintenance setting updated.')}
                />
              </label>
              <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 text-sm">
                <span>
                  <strong className="block text-slate-900">Allow registration</strong>
                  <span className="text-xs text-slate-500">নতুন learner signup নিয়ন্ত্রণ করুন।</span>
                </span>
                <input
                  type="checkbox"
                  checked={settings.allowRegistration}
                  onChange={event => void handleUpdateSettings({ allowRegistration: event.target.checked }, 'Registration setting updated.')}
                />
              </label>
            </div>
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
              AI pause control উপরের global action bar-এ আছে। Provider key, quota, এবং model verification আলাদা Provider Control tab-এ পরিচালনা করুন।
            </div>
          </div>
        </div>
      )}

      {/* 6. Admin Audit Log */}
      {subTab === 'audit' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-900 text-base">অডিট ট্রেইল (Administrative Actions Log)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="p-2.5">সময় (Timestamp)</th>
                  <th className="p-2.5">অ্যাকশন</th>
                  <th className="p-2.5">টার্গেট</th>
                  <th className="p-2.5">বিস্তারিত বিবরণ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="p-2.5 font-mono text-[11px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td className="p-2.5 font-bold text-slate-900">{log.action}</td>
                    <td className="p-2.5 text-slate-600">{log.targetType}</td>
                    <td className="p-2.5 text-slate-700 font-medium">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
