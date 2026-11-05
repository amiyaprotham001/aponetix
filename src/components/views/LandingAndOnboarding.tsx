import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Award,
  Layers,
  Cpu,
  Compass,
  Star,
  Clock,
  Check,
} from 'lucide-react';
import { UserProfile, CefrLevel } from '../../types';
import { StorageService } from '../../lib/storage';

interface LandingProps {
  user: UserProfile;
  onStartLearning: (lessonId?: string) => void;
  onSelectTab: (tab: string) => void;
  onUserUpdated: (u: UserProfile) => void;
}

export const LandingAndOnboarding: React.FC<LandingProps> = ({
  user,
  onStartLearning,
  onSelectTab,
  onUserUpdated,
}) => {
  const [showAssessment, setShowAssessment] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<UserProfile['goal']>(user.goal);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(user.currentLevel);

  const handleSavePreferences = () => {
    const updated = StorageService.updateUser({
      goal: selectedGoal,
      currentLevel: selectedLevel,
    });
    onUserUpdated(updated);
    setShowAssessment(false);
  };

  const levelOptions: { level: CefrLevel; titleBn: string; descBn: string }[] = [
    {
      level: 'Pre-A1',
      titleBn: 'একদম শূন্য থেকে শুরু (Absolute Beginner)',
      descBn: 'ইংরেজি বর্ণমালা ও শব্দের উচ্চারণ বুঝতে সমস্যা হয়।',
    },
    {
      level: 'A1',
      titleBn: 'প্রাথমিক ইংরেজি (Elementary)',
      descBn: 'সহজ বাক্য বুঝি কিন্তু নিজে বানিয়ে বলতে পারি না।',
    },
    {
      level: 'A2',
      titleBn: 'প্রাত্যহিক যোগাযোগ (Pre-Intermediate)',
      descBn: 'পরিচিত বিষয়ে কথা বলতে পারি কিন্তু ব্যাকরণে দ্বিধা থাকে।',
    },
    {
      level: 'B1',
      titleBn: 'মধ্যবর্তী পর্যায় (Intermediate)',
      descBn: 'অধিকাংশ কথা বুঝতে পারি, ফ্লুয়েন্সি ও ভোকাবুলারি বাড়ানো দরকার।',
    },
    {
      level: 'B2',
      titleBn: 'আইইএলটিএস প্রস্তুতি (IELTS Candidate)',
      descBn: 'আইইএলটিএস ব্যান্ড ৬.৫ - ৭.৫ স্কোর অর্জনের সুনির্দিষ্ট লক্ষ্য।',
    },
  ];

  return (
    <div className="space-y-16 py-6">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 text-white p-8 sm:p-12 lg:p-16 shadow-2xl">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs sm:text-sm font-semibold">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>বাংলাদেশী শিক্ষার্থীদের জন্য বিশেষায়িত প্ল্যাটফর্ম</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight text-white font-bengali">
            ধাপে ধাপে ইংরেজি শিখুন।{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-200 to-cyan-300">
              গড়ে তুলুন সাবলীলতা।
            </span>
          </h1>

          <p className="text-base sm:text-xl text-slate-300 leading-relaxed font-bengali">
            কোনো জটিলতা নয়—বাংলায় সহজ ব্যাখ্যা, ৫টি ভার্ব ফর্মসহ শব্দভাণ্ডার, ব্যাকরণ ল্যাব এবং আইইএলটিএস ব্যান্ড ৭+ কৌশল নিয়ে তৈরি আপনার নির্ভরযোগ্য সহযাত্রী।
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-4">
            <button
              onClick={() => onStartLearning('lesson-a1-alphabet-sounds')}
              className="flex items-center gap-2.5 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow-lg hover:shadow-emerald-500/25 transition-all text-sm sm:text-base font-english"
            >
              <span>Start First Lesson Now (Pre-A1)</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              onClick={() => setShowAssessment(true)}
              className="flex items-center gap-2 px-5 py-3.5 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold rounded-xl transition text-sm sm:text-base"
            >
              <Compass className="w-4 h-4 text-teal-300" />
              <span>লেভেল অ্যাসেসমেন্ট ও লক্ষ্য নির্বাচন</span>
            </button>
          </div>

          <div className="pt-6 flex flex-wrap items-center gap-6 text-xs text-slate-300 border-t border-slate-700/60">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>কোনো বাধ্যতামূলক টেস্ট ছাড়াই শুরু</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>বাংলা অর্থ ও অডিও উচ্চারণসহ ভোকাবুলারি</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>আইইএলটিএস ব্যান্ড রুব্রিক বিশ্লেষণ</span>
            </div>
          </div>
        </div>
      </section>

      {/* Level Assessment Modal / Drawer */}
      {showAssessment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  আপনার বর্তমান স্তর ও লক্ষ্য নির্বাচন করুন
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  এটি আপনার জন্য সঠিক পাঠক্রম নির্ধারণে সাহায্য করবে।
                </p>
              </div>
              <button
                onClick={() => setShowAssessment(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Level selection */}
            <div className="space-y-3">
              <label className="text-sm font-bold text-slate-800">
                ১. ইংরেজিতে আপনার বর্তমান অবস্থা কেমন মনে করেন?
              </label>
              <div className="space-y-2">
                {levelOptions.map(opt => (
                  <div
                    key={opt.level}
                    onClick={() => setSelectedLevel(opt.level)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start gap-3 ${
                      selectedLevel === opt.level
                        ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border mt-0.5 flex items-center justify-center ${
                      selectedLevel === opt.level ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'
                    }`}>
                      {selectedLevel === opt.level && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900">
                        {opt.level} — {opt.titleBn}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{opt.descBn}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Goal selection */}
            <div className="space-y-2 pt-2">
              <label className="text-sm font-bold text-slate-800">
                ২. আপনার প্রধান শিক্ষণ লক্ষ্য কী?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'ielts', label: '🎯 IELTS Band 7+' },
                  { id: 'job_interview', label: '💼 চাকরির ইন্টারভিউ ও অফিস' },
                  { id: 'daily_spoken', label: '🗣️ সাবলীল দৈনন্দিন স্পোকেন' },
                  { id: 'study_abroad', label: '✈️ উচ্চশিক্ষার প্রস্তুতি' },
                ].map(g => (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGoal(g.id as any)}
                    className={`p-2.5 rounded-lg border text-xs font-semibold text-left transition ${
                      selectedGoal === g.id
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setShowAssessment(false)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800"
              >
                পরে করব
              </button>
              <button
                onClick={handleSavePreferences}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl transition shadow-md"
              >
                সংরক্ষণ করুন ও শুরু করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Core Learning Pillars */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            শিক্ষার ৪টি স্তম্ভ
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            কীভাবে ফ্লুয়েন্টস্টেপ আপনাকে সাবলীল করে তুলবে?
          </h2>
          <p className="text-slate-600 text-sm">
            মুখস্থ না করে বাস্তবসম্মত প্রেক্ষাপট ও বৈজ্ঞানিক নিয়মে ইংরেজি আয়ত্ত করার সমাধান।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div
            onClick={() => onSelectTab('vocabulary')}
            className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-lg transition cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4 group-hover:scale-110 transition">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5 flex items-center justify-between">
              <span>ভোকাবুলারি একাডেমি</span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              V1 থেকে V5 পর্যন্ত ৫টি ভার্ব ফর্ম, বাংলা অর্থ, একাধিক অর্থ, সমার্থক-বিপরীতার্থক শব্দ ও কলকেশন।
            </p>
          </div>

          <div
            onClick={() => onSelectTab('sentence-lab')}
            className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-teal-400 hover:shadow-lg transition cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center mb-4 group-hover:scale-110 transition">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5 flex items-center justify-between">
              <span>বাক্য বিশ্লেষণাগার</span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              বাক্যের Subject, Verb, Object বিশ্লেষণ, টেন্সের প্রকৃতি ও হাঁ-না-প্রশ্নবোধক রূপান্তর সরাসরি দেখুন।
            </p>
          </div>

          <div
            onClick={() => onSelectTab('ielts')}
            className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-lg transition cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4 group-hover:scale-110 transition">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5 flex items-center justify-between">
              <span>আইইএলটিএস কেন্দ্র</span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Academic ও General Training রাইটিং টাস্ক ১ ও ২ এর এসেসমেন্ট ক্রাইটেরিয়া এবং স্পিকিং কিউ-কার্ড প্রস্তুতি।
            </p>
          </div>

          <div
            onClick={() => onSelectTab('srs')}
            className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-amber-400 hover:shadow-lg transition cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4 group-hover:scale-110 transition">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5 flex items-center justify-between">
              <span>স্মৃতি ও রিভিশন (SRS)</span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              বৈজ্ঞানিক SM-2 অ্যালগরিদমের মাধ্যমে ভুলে যাওয়ার আগেই দুর্বল বিষয়গুলো স্বয়ংক্রিয়ভাবে রিভিশন কিউতে আসবে।
            </p>
          </div>
        </div>
      </section>

      {/* Quick Action Banner */}
      <section className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="text-xl sm:text-2xl font-bold font-bengali">
            আজকের প্রথম পাঠ সম্পন্ন করতে প্রস্তুত?
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            লেসন ১: ইংরেজি বর্ণমালা ও প্রাথমিক উচ্চারণ সচেতনতা (১০ মিনিট)
          </p>
        </div>
        <button
          onClick={() => onStartLearning('lesson-a1-alphabet-sounds')}
          className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl shadow-lg transition whitespace-nowrap"
        >
          পাঠ শুরু করুন →
        </button>
      </section>

    </div>
  );
};
