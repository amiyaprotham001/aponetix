import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ChevronRight,
  Filter,
  Search,
  Sparkles,
  Award,
} from 'lucide-react';
import { CourseTrack, LessonContent, LessonProgress } from '../../types';

interface CoursesViewProps {
  tracks: CourseTrack[];
  lessons: LessonContent[];
  progressList: LessonProgress[];
  onOpenLesson: (lessonId: string) => void;
}

export const CoursesView: React.FC<CoursesViewProps> = ({
  tracks,
  lessons,
  progressList,
  onOpenLesson,
}) => {
  const [selectedTrackId, setSelectedTrackId] = useState<string>(tracks[0]?.id || 'track-a-foundations');
  const [searchQuery, setSearchQuery] = useState('');

  const activeTrack = tracks.find(t => t.id === selectedTrackId) || tracks[0];

  const getLessonProgress = (lessonId: string) => {
    return progressList.find(p => p.lessonId === lessonId);
  };

  const filteredLessons = lessons.filter(l => {
    const matchesTrack = l.trackId === selectedTrackId;
    const matchesSearch =
      searchQuery === '' ||
      l.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.titleBn.includes(searchQuery);
    return matchesTrack && matchesSearch;
  });

  return (
    <div className="space-y-8 py-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            পাঠ্যক্রম ও সিলেবাস
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            ইংরেজি কোর্স ও মডিউলসমূহ
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ফাউন্ডেশন থেকে শুরু করে আইইএলটিএস পর্যন্ত কাঠামোগত শিক্ষা ট্র্যাক।
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="লেসন খুঁজুন (English / বাংলা)..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Track Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {tracks.map(t => {
          const isSelected = t.id === selectedTrackId;
          return (
            <button
              key={t.id}
              onClick={() => setSelectedTrackId(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 ${
                isSelected
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{t.code}: {t.titleEn}</span>
              <span className={`px-1.5 py-0.5 text-[10px] rounded-md ${
                isSelected ? 'bg-emerald-500 text-slate-950' : 'bg-slate-100 text-slate-600'
              }`}>
                {t.cefrLevelRange}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Track Overview Card */}
      {activeTrack && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 border border-emerald-200/60 rounded-2xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-emerald-600 text-white text-xs font-bold rounded">
                  {activeTrack.code}
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  {activeTrack.titleBn}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 font-medium">
                {activeTrack.taglineBn}
              </p>
              <p className="text-xs text-slate-500 max-w-2xl pt-1">
                {activeTrack.descriptionBn}
              </p>
            </div>

            <div className="flex items-center gap-4 bg-white/80 backdrop-blur-xs p-4 rounded-xl border border-emerald-100 self-start md:self-auto">
              <div>
                <div className="text-xs text-slate-500 font-medium">উপলব্ধ পাঠ</div>
                <div className="text-xl font-black text-slate-900">{filteredLessons.length} টি লেসন</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredLessons.map(lesson => {
          const prog = getLessonProgress(lesson.id);
          const isDone = prog?.status === 'completed';

          return (
            <div
              key={lesson.id}
              className={`rounded-2xl border p-6 transition-all flex flex-col justify-between ${
                isDone
                  ? 'bg-emerald-50/30 border-emerald-300/80 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-800 text-[11px] font-bold rounded">
                      {lesson.cefrLevel}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{lesson.estimatedMinutes} মিনিট</span>
                    </span>
                  </div>

                  {isDone ? (
                    <div className="flex items-center gap-1 text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>স্কোর: {prog.quizScorePercent}%</span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 font-medium">নূতন পাঠ</span>
                  )}
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition">
                    {lesson.titleEn}
                  </h3>
                  <div className="text-sm font-semibold text-emerald-700 mt-0.5">
                    {lesson.titleBn}
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                    {lesson.descriptionBn}
                  </p>
                </div>

                {lesson.learningObjectivesBn && lesson.learningObjectivesBn.length > 0 && (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
                    <div className="text-[11px] font-bold text-slate-700">কী শিখবেন:</div>
                    <ul className="text-xs text-slate-600 space-y-0.5 list-disc list-inside">
                      {lesson.learningObjectivesBn.slice(0, 2).map((obj, i) => (
                        <li key={i} className="line-clamp-1">{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-5 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {lesson.exercises?.questions?.length || 0} টি অনুশীলন প্রশ্ন
                </span>
                <button
                  onClick={() => onOpenLesson(lesson.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs ${
                    isDone
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  <span>{isDone ? 'পুনরায় প্র্যাকটিস' : 'পাঠ শুরু করুন'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredLessons.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-700">কোনো লেসন পাওয়া যায়নি</h3>
          <p className="text-xs text-slate-500 mt-1">অন্য কোনো ফিল্টার বা অনুসন্ধান শব্দ ব্যবহার করুন।</p>
        </div>
      )}
    </div>
  );
};
