import React, { useState } from 'react';
import {
  Activity,
  Flame,
  Award,
  BookOpen,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Target,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { UserProfile, LessonContent, LessonProgress, SrsCard } from '../../types';
import { getRecommendedActivities, LearningRecommendation } from '../../lib/recommendation';
import { StorageService } from '../../lib/storage';

interface LearnerDashboardProps {
  user: UserProfile;
  lessons: LessonContent[];
  progressList: LessonProgress[];
  dueCards: SrsCard[];
  onNavigate: (tab: string, targetId?: string) => void;
  onUserUpdated: (u: UserProfile) => void;
}

export const LearnerDashboardView: React.FC<LearnerDashboardProps> = ({
  user,
  lessons,
  progressList,
  dueCards,
  onNavigate,
  onUserUpdated,
}) => {
  const recommendations = getRecommendedActivities({
    dueCards,
    lessons,
    progressList,
    targetLevel: user.targetLevel,
  });

  const completedLessonsCount = progressList.filter(p => p.status === 'completed').length;
  const totalLessonsCount = lessons.length;
  const progressPercent = totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;

  // Average quiz score
  const scoredLessons = progressList.filter(p => p.quizScorePercent !== undefined);
  const avgQuizScore = scoredLessons.length > 0
    ? Math.round(scoredLessons.reduce((acc, p) => acc + (p.quizScorePercent || 0), 0) / scoredLessons.length)
    : 100;

  const handleUpdateDailyGoal = (mins: number) => {
    const updated = StorageService.updateUser({ dailyTargetMinutes: mins });
    onUserUpdated(updated);
  };

  return (
    <div className="space-y-8 py-4 max-w-5xl mx-auto">
      {/* Top Welcome Card */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-xs font-bold rounded-md border border-emerald-400/30">
              Learner Progress Center
            </span>
            <span className="text-xs text-slate-300">শিক্ষার্থী: {user.name}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-bengali">
            আপনার ইংরেজি শিক্ষার অগ্রগতি ও বিশ্লেষণ
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
            বর্তমান পর্যায়: <strong className="text-emerald-400">{user.currentLevel}</strong> • লক্ষ্য পর্যায়: <strong className="text-cyan-300">{user.targetLevel} (IELTS)</strong>
          </p>
        </div>

        {/* Streak & Daily Minutes */}
        <div className="flex items-center gap-4 bg-white/10 backdrop-blur-xs p-4 rounded-2xl border border-white/10 self-start md:self-auto">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
              <Flame className="w-6 h-6 fill-current" />
            </div>
            <div>
              <div className="text-lg font-black">{user.streakDays} দিন</div>
              <div className="text-[10px] text-slate-400">অব্যাহত স্ট্রিক</div>
            </div>
          </div>

          <div className="w-px h-8 bg-white/20"></div>

          <div>
            <div className="text-lg font-black">{user.dailyTargetMinutes} মিনিট</div>
            <div className="text-[10px] text-slate-400">দৈনিক লক্ষ্য</div>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500">সম্পন্ন পাঠ (Lessons)</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {completedLessonsCount} / {totalLessonsCount}
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">
            {progressPercent}% পাঠ্যক্রম সম্পন্ন
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500">গড় কুইজ নির্ভুলতা</div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">
            {avgQuizScore}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">সংরক্ষিত কুইজ স্কোর</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500">পেন্ডিং রিভিশন (Due SRS)</div>
          <div className="text-2xl sm:text-3xl font-black text-amber-600 mt-1">
            {dueCards.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">আজকের স্মৃতি কিউ</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500">সংরক্ষিত নোটস ও শব্দ</div>
          <div className="text-2xl sm:text-3xl font-black text-indigo-600 mt-1">
            {StorageService.getNotebook().length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">ব্যক্তিগত নোটবুকে</div>
        </div>
      </div>

      {/* Transparent Pedagogical Recommendations Engine (Section 21) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" />
              <span>আপনার জন্য পরবর্তী সুপারিশকৃত অ্যাক্টিভিটি (Smart Next Steps)</span>
            </h3>
            <p className="text-xs text-slate-500">
              আপনার শিখন রুটিন ও দুর্বল বিষয়ের ওপর ভিত্তি করে স্বচ্ছ নিয়মে সাজানো।
            </p>
          </div>
          <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 text-xs font-bold rounded-md">
            অ্যালগরিদম র‍্যাংকিং
          </span>
        </div>

        <div className="space-y-3 pt-2">
          {recommendations.map((rec, rIdx) => (
            <div
              key={rec.id}
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-emerald-50/40 hover:border-emerald-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">
                    {rIdx + 1}
                  </span>
                  <h4 className="font-bold text-sm text-slate-900 font-english">
                    {rec.titleEn}
                  </h4>
                  <span className="text-xs font-semibold text-emerald-800">
                    ({rec.titleBn})
                  </span>
                </div>
                <p className="text-xs text-slate-600 pl-7">
                  💡 <strong>কারণ:</strong> {rec.reasonBn}
                </p>
              </div>

              <button
                onClick={() => onNavigate(rec.targetTab, rec.targetId)}
                className="px-4 py-2 bg-slate-900 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 self-start sm:self-auto shrink-0"
              >
                <span>শুরু করুন</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Daily Study Target Setting */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Target className="w-5 h-5 text-indigo-600" />
          <span>দৈনিক পড়াশোনার লক্ষ্য সামঞ্জস্য করুন</span>
        </h3>
        <p className="text-xs text-slate-600">
          প্রতিদিন অল্প সময় হলেও নিয়মিত অনুশীলন ভাষাগত সাবলীলতা তৈরিতে জাদুকরী ভূমিকা রাখে।
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {[10, 15, 20, 30, 45].map(mins => (
            <button
              key={mins}
              onClick={() => handleUpdateDailyGoal(mins)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                user.dailyTargetMinutes === mins
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {mins} মিনিট / দিন
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
