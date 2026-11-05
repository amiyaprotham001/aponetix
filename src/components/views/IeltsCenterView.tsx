import React, { useState, useEffect } from 'react';
import {
  Award,
  BookOpen,
  Volume2,
  Edit3,
  Mic,
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  ShieldAlert,
  Calendar,
  CheckSquare,
  Sparkles,
  Bookmark,
  TrendingUp,
  FileText,
  Clock,
  Headphones,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { speakEnglish } from '../../lib/audio';
import { StorageService } from '../../lib/storage';
import { IeltsMockAttempt } from '../../types';

export const IeltsCenterView: React.FC = () => {
  const [activeModule, setActiveModule] = useState<
    'overview' | 'listening' | 'reading' | 'writing' | 'speaking' | 'calculator' | 'study-plan' | 'mock-history'
  >('overview');
  const [ieltsType, setIeltsType] = useState<'academic' | 'general'>('academic');

  // Speaking Part 2 Timer state (60s prep countdown)
  const [prepTime, setPrepTime] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Band Calculator State
  const [listeningScore, setListeningScore] = useState(30);
  const [readingScore, setReadingScore] = useState(32);
  const [writingBand, setWritingBand] = useState(6.5);
  const [speakingBand, setSpeakingBand] = useState(7.0);

  // Listening Mini-Practice Quiz State
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [listeningSubmitted, setListeningSubmitted] = useState(false);

  // Reading Mini-Practice Quiz State
  const [readingAnswers, setReadingAnswers] = useState<Record<string, string>>({});
  const [readingSubmitted, setReadingSubmitted] = useState(false);

  // Mock History State
  const [mockHistory, setMockHistory] = useState<IeltsMockAttempt[]>(() =>
    StorageService.getIeltsMockAttempts()
  );
  const [mockSuccessMsg, setMockSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && prepTime > 0) {
      interval = setInterval(() => {
        setPrepTime(t => t - 1);
      }, 1000);
    } else if (prepTime === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      speakEnglish('Time is up. Please begin speaking now.');
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, prepTime]);

  const handleStartTimer = () => setIsTimerRunning(true);
  const handlePauseTimer = () => setIsTimerRunning(false);
  const handleResetTimer = () => {
    setIsTimerRunning(false);
    setPrepTime(60);
  };

  const calculateListeningBand = (correct: number) => {
    if (correct >= 39) return 9.0;
    if (correct >= 37) return 8.5;
    if (correct >= 35) return 8.0;
    if (correct >= 32) return 7.5;
    if (correct >= 30) return 7.0;
    if (correct >= 26) return 6.5;
    if (correct >= 23) return 6.0;
    if (correct >= 18) return 5.5;
    return 5.0;
  };

  const calculateReadingBand = (correct: number) => {
    if (correct >= 39) return 9.0;
    if (correct >= 37) return 8.5;
    if (correct >= 35) return 8.0;
    if (correct >= 33) return 7.5;
    if (correct >= 30) return 7.0;
    if (correct >= 27) return 6.5;
    if (correct >= 23) return 6.0;
    if (correct >= 19) return 5.5;
    return 5.0;
  };

  const lBand = calculateListeningBand(listeningScore);
  const rBand = calculateReadingBand(readingScore);
  const rawOverall = (lBand + rBand + writingBand + speakingBand) / 4;
  const estimatedOverallBand = Number((Math.round(rawOverall * 2) / 2).toFixed(1));

  const handleSaveMockToHistory = () => {
    const newAttempt: IeltsMockAttempt = {
      id: `mock-${Date.now()}`,
      userId: StorageService.getUser().id,
      date: new Date().toISOString().split('T')[0],
      testType: ieltsType,
      listeningBand: lBand,
      readingBand: rBand,
      writingBand,
      speakingBand,
      overallBand: estimatedOverallBand,
      notes: `Calculated with Listening (${listeningScore}/40) & Reading (${readingScore}/40)`,
    };

    StorageService.saveIeltsMockAttempt(newAttempt);
    setMockHistory(StorageService.getIeltsMockAttempts());
    setMockSuccessMsg('ব্যান্ড স্কোর সফলভাবে আপনার মক টেস্ট ইতিহাসে সংরক্ষিত হয়েছে!');
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    setTimeout(() => setMockSuccessMsg(null), 3000);
  };

  return (
    <div className="space-y-8 py-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-md">
              IELTS Prep Hub
            </span>
            <span className="text-xs text-slate-500 font-medium">Academic & General Training</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            আইইএলটিএস প্রস্তুতি কেন্দ্র
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ব্যান্ড ৭+ লক্ষ্য অর্জনে লিসেনিং, রিডিং, রাইটিং টাস্ক ১/২, স্পিকিং কিউ-কার্ড ও স্টাডি প্ল্যানার।
          </p>
        </div>

        {/* Academic vs General Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start md:self-auto">
          <button
            onClick={() => setIeltsType('academic')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              ieltsType === 'academic' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Academic (উচ্চশিক্ষা)
          </button>
          <button
            onClick={() => setIeltsType('general')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              ieltsType === 'general' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            General Training (ইমিগ্রেশন)
          </button>
        </div>
      </div>

      {/* Uncertainty and Non-affiliation Notice */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>শিক্ষামূলক নির্দেশিকা ও সতর্কবার্তা:</strong> ফ্লুয়েন্টস্টেপ বিডি একটি স্বাধীন শিক্ষামূলক অনুশীলন ব্যবস্থা।
          এই প্ল্যাটফর্মটি British Council, IDP, অথবা Cambridge Assessment English এর সাথে অনুমোদিত বা সংশ্লিষ্ট নয়।
          এখানে প্রদত্ত ব্যান্ড স্কোরসমূহ কম্পিউটারভিত্তিক অনুমিত প্রাক্কলন যা শিক্ষার্থীদের প্রস্তুতি যাচাইয়ের জন্য পরিকল্পিত।
        </div>
      </div>

      {mockSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{mockSuccessMsg}</span>
        </div>
      )}

      {/* Module Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { id: 'overview', label: '📋 ওভারভিউ ও রুব্রিক' },
          { id: 'listening', label: '🎧 Listening কৌশল ও টেস্ট' },
          { id: 'reading', label: '📖 Reading কৌশল ও টেস্ট' },
          { id: 'writing', label: '✍️ Writing Task 1 & 2' },
          { id: 'speaking', label: '🗣️ Speaking 3-Part প্র্যাকটিস' },
          { id: 'calculator', label: '🧮 ব্যান্ড স্কোর সিমুলেটর' },
          { id: 'study-plan', label: '📅 স্টাডি প্ল্যানার' },
          { id: 'mock-history', label: '📊 মক হিস্ট্রি' },
        ].map(mod => (
          <button
            key={mod.id}
            onClick={() => setActiveModule(mod.id as any)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
              activeModule === mod.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>{mod.label}</span>
          </button>
        ))}
      </div>

      {/* 1. Overview & Rubrics */}
      {activeModule === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>৪টি প্রধান এসেসমেন্ট ক্রাইটেরিয়া (Assessment Criteria)</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                আইইএলটিএস রাইটিং ও স্পিকিং এ প্রতিটি অংশের জন্য ২৫% করে মোট ১০০% নম্বর নির্ধারিত হয়:
              </p>
              <div className="space-y-2 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="font-bold text-slate-900">1. Task Achievement / Response (TA/TR)</div>
                  <div className="text-slate-600 mt-0.5">প্রশ্নের সব অংশের পূর্ণাঙ্গ ও প্রাসঙ্গিক উত্তর প্রদান করা।</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="font-bold text-slate-900">2. Coherence & Cohesion (CC)</div>
                  <div className="text-slate-600 mt-0.5">প্যারাগ্রাফ বিন্যাস ও লিঙ্কিং ওয়ার্ডসের যৌক্তিক প্রবাহ।</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="font-bold text-slate-900">3. Lexical Resource (LR)</div>
                  <div className="text-slate-600 mt-0.5">উন্নত শব্দভাণ্ডার, সঠিক কলকেশন ও বানানের নির্ভুলতা।</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="font-bold text-slate-900">4. Grammatical Range & Accuracy (GRA)</div>
                  <div className="text-slate-600 mt-0.5">সিম্পল ও কমপ্লেক্স বাক্যের গঠন এবং ব্যাকরণগত শুদ্ধতা।</div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                <span>ব্যান্ড স্কেল নির্দেশিকা (Band 0 to 9)</span>
              </h3>
              <div className="space-y-2 text-xs">
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="font-bold text-emerald-900">Band 8.0 - 9.0: Expert & Very Good User</div>
                  <div className="text-emerald-700 text-[11px] mt-0.5">সম্পূর্ণ সাবলীল, জটিল যুক্তিতর্কে দক্ষ, কদাচিৎ ছোটখাটো অসাবধানতা।</div>
                </div>
                <div className="p-2.5 bg-teal-50 border border-teal-200 rounded-xl">
                  <div className="font-bold text-teal-900">Band 7.0 - 7.5: Good User (অধিকাংশ বিশ্ববিদ্যালয়ের লক্ষ্য)</div>
                  <div className="text-teal-700 text-[11px] mt-0.5">কার্যকরভাবে ইংরেজি ব্যবহারে সক্ষম, জটিল বাক্য ব্যবহারে সাবলীল।</div>
                </div>
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="font-bold text-amber-900">Band 6.0 - 6.5: Competent User</div>
                  <div className="text-amber-700 text-[11px] mt-0.5">পরিচিত পরিস্থিতিতে উপযুক্ত প্রকাশ, অপরিচিত বিষয়ে ভুলভ্রান্তি।</div>
                </div>
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl">
                  <div className="font-bold text-rose-900">Band 5.0 - 5.5: Modest User</div>
                  <div className="text-rose-700 text-[11px] mt-0.5">আংশিক ধারণা প্রকাশ করতে পারে, ব্যাকরণ ও শব্দে বহুবিধ ভুল।</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Listening Module */}
      {activeModule === 'listening' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-700">
                <Headphones className="w-4 h-4" />
                <span>IELTS Listening (Section 1-4 Strategy & Practice)</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 mt-1">
                লিসেনিং সেকশন নির্দেশিকা ও ইন্টারঅ্যাকটিভ টেস্ট
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                ৪০টি প্রশ্ন, ৩০ মিনিট অডিও প্লেব্যাক + ১০ মিনিট অ্যানসার শিট ট্রান্সফার টাইম।
              </p>
            </div>

            {/* Core Strategies */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">১. অডিও শুরুর আগে স্কিমিং</div>
                <p className="text-slate-600">যে ৩০ সেকেন্ড বিরতি পাবেন, তাতে প্রশ্ন ও অপশনের মূল কিওয়ার্ডগুলো দ্রুত দাগিয়ে নিন।</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">২. উত্তর টাইপ অনুমান (Prediction)</div>
                <p className="text-slate-600">শূন্যস্থানে সংখ্যা, নাম, স্থান নাকি তারিখ বসবে তা আগেই অনুমান করুন।</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">৩. ডিস্ট্র্যাক্টর ফাঁদ (Distractors)</div>
                <p className="text-slate-600">বক্তা প্রথমে একটি তথ্য দিয়ে পরে 'Actually, wait, no' বলে বদলে দিলে দ্বিতীয়টিই সঠিক।</p>
              </div>
            </div>

            {/* Interactive Listening Practice Audio & Questions */}
            <div className="p-6 bg-indigo-50/60 rounded-2xl border border-indigo-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-indigo-900 uppercase">
                  অরিজিনাল সেকশন ১ প্র্যাকটিস অডিও:
                </span>
                <button
                  onClick={() =>
                    speakEnglish(
                      'Hello, City Council Library services. How may I help you? Good afternoon, I would like to register for a library membership card. Certainly. May I have your full surname first? Yes, it is Rahman, spelled R-A-H-M-A-N. And your residential address? I live at 14 Green Park Road. Thank you. Our annual student fee is 25 dollars.'
                    )
                  }
                  className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-500 transition flex items-center gap-1.5"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>অডিও শুনুন (Play Audio)</span>
                </button>
              </div>

              {/* Questions */}
              <div className="space-y-4 pt-2">
                <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 font-english">
                    Question 1: What is the caller's surname?
                  </div>
                  <input
                    type="text"
                    disabled={listeningSubmitted}
                    value={listeningAnswers['lq1'] || ''}
                    onChange={e => setListeningAnswers(prev => ({ ...prev, lq1: e.target.value }))}
                    placeholder="Type surname here..."
                    className="w-full sm:w-64 px-3 py-2 border rounded-lg font-english"
                  />
                  {listeningSubmitted && (
                    <div className="text-[11px] text-emerald-700 font-bold">
                      সঠিক উত্তর: <strong>Rahman</strong> (স্পেলিং: R-A-H-M-A-N)
                    </div>
                  )}
                </div>

                <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 font-english">
                    Question 2: What is the annual student membership fee?
                  </div>
                  <input
                    type="text"
                    disabled={listeningSubmitted}
                    value={listeningAnswers['lq2'] || ''}
                    onChange={e => setListeningAnswers(prev => ({ ...prev, lq2: e.target.value }))}
                    placeholder="Type amount in dollars..."
                    className="w-full sm:w-64 px-3 py-2 border rounded-lg font-english"
                  />
                  {listeningSubmitted && (
                    <div className="text-[11px] text-emerald-700 font-bold">
                      সঠিক উত্তর: <strong>$25</strong> বা <strong>25 dollars</strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                {!listeningSubmitted ? (
                  <button
                    onClick={() => {
                      setListeningSubmitted(true);
                      confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
                    }}
                    className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-500 transition"
                  >
                    উত্তর যাচাই করুন
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setListeningSubmitted(false);
                      setListeningAnswers({});
                    }}
                    className="px-5 py-2 bg-slate-200 text-slate-800 rounded-xl text-xs font-bold hover:bg-slate-300 transition"
                  >
                    পুনরায় টেস্ট দিন
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Reading Module */}
      {activeModule === 'reading' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                <BookOpen className="w-4 h-4" />
                <span>IELTS Reading (Academic & General Strategies)</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 mt-1">
                রিডিং কৌশল ও True / False / Not Given মাস্টারক্লাস
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                ৩টি প্যাসেজ, ৪০টি প্রশ্ন, ৬০ মিনিট সময়। কোনো অতিরিক্ত ট্রান্সফার সময় নেই!
              </p>
            </div>

            {/* Strategy Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-1">
                <div className="font-bold text-emerald-950">True / Yes</div>
                <p className="text-slate-600">প্যাসেজের তথ্যের সাথে প্রশ্নটির অর্থ ১০০% হুবহু মিলে যায়।</p>
              </div>
              <div className="p-4 bg-rose-50/50 rounded-xl border border-rose-100 space-y-1">
                <div className="font-bold text-rose-950">False / No</div>
                <p className="text-slate-600">প্যাসেজের বিবৃতির ঠিক বিপরীত বা সাংঘর্ষিক তথ্য প্রশ্নে দেওয়া হয়েছে।</p>
              </div>
              <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100 space-y-1">
                <div className="font-bold text-amber-950">Not Given</div>
                <p className="text-slate-600">তথ্যটি সত্য হতে পারে কিন্তু প্যাসেজে তা নিশ্চিত করার প্রমাণ নেই।</p>
              </div>
            </div>

            {/* Practice Reading Passage */}
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <div className="text-xs font-bold text-slate-800 uppercase">
                মিনি রিডিং প্যাসেজ: "Renewable Solar Irrigation in Rural Bangladesh"
              </div>
              <p className="text-xs sm:text-sm font-english text-slate-700 leading-relaxed bg-white p-4 rounded-xl border border-slate-200">
                "In traditional Bangladeshi agriculture, diesel generators have long powered irrigation pumps, consuming substantial fossil fuel and causing emissions. In 2018, the government and international partners initiated solar-powered irrigation pumps. By replacing expensive diesel with abundant sunlight, farmers reported an average 35% reduction in crop irrigation expenses, although the initial equipment setup required external subsidies."
              </p>

              {/* Questions */}
              <div className="space-y-3">
                <div className="p-4 bg-white rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="font-bold text-slate-900 font-english">
                    Statement 1: Solar-powered pumps reduced irrigation expenses for farmers by thirty-five percent.
                  </div>
                  <div className="flex gap-2">
                    {['TRUE', 'FALSE', 'NOT GIVEN'].map(opt => (
                      <button
                        key={opt}
                        onClick={() => setReadingAnswers(prev => ({ ...prev, rq1: opt }))}
                        className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                          readingAnswers['rq1'] === opt
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {readingSubmitted && (
                    <div className="text-[11px] text-emerald-700 font-bold">
                      সঠিক উত্তর: <strong>TRUE</strong> (প্যাসেজে সরাসরি "average 35% reduction in crop irrigation expenses" উল্লেখ রয়েছে)
                    </div>
                  )}
                </div>

                <div className="p-4 bg-white rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="font-bold text-slate-900 font-english">
                    Statement 2: Most farmers in Bangladesh currently own private electric vehicles.
                  </div>
                  <div className="flex gap-2">
                    {['TRUE', 'FALSE', 'NOT GIVEN'].map(opt => (
                      <button
                        key={opt}
                        onClick={() => setReadingAnswers(prev => ({ ...prev, rq2: opt }))}
                        className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                          readingAnswers['rq2'] === opt
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {readingSubmitted && (
                    <div className="text-[11px] text-amber-700 font-bold">
                      সঠিক উত্তর: <strong>NOT GIVEN</strong> (প্যাসেজে কৃষকদের ইলেকট্রিক গাড়ি থাকার কোনো উল্লেখই নেই)
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                {!readingSubmitted ? (
                  <button
                    onClick={() => {
                      setReadingSubmitted(true);
                      confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
                    }}
                    className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-500 transition"
                  >
                    উত্তর সাবমিট করুন
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setReadingSubmitted(false);
                      setReadingAnswers({});
                    }}
                    className="px-5 py-2 bg-slate-200 text-slate-800 rounded-xl text-xs font-bold hover:bg-slate-300 transition"
                  >
                    পুনরায় টেস্ট দিন
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Writing Module */}
      {activeModule === 'writing' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  IELTS Writing Task 1 & Task 2 Masterclass
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Academic (Charts/Graphs/Maps) & General Training (Formal/Informal Letters) + Task 2 Essays.
                </p>
              </div>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs font-bold rounded">
                ৬০ মিনিট মোট সময়
              </span>
            </div>

            {/* Task 1 Breakdown */}
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Writing Task 1 ({ieltsType === 'academic' ? 'Academic Report' : 'General Letter'} - ১৫০ শব্দ, ২০ মিনিট):
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {ieltsType === 'academic'
                  ? 'চার্ট বা গ্রাফের প্রধান ট্রেন্ড ও মূল পরিবর্তনগুলো (Overview) তুলে ধরুন। কোনো ব্যক্তিগত মতামত দেওয়া যাবে না।'
                  : 'উদ্দেশ্য অনুযায়ী ফর্মাল বা ইনফরমাল টোন বজায় রাখুন এবং প্রশ্নের সবকটি বুলেট পয়েন্টের উত্তর দিন।'}
              </p>
              <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs font-english space-y-1">
                <div className="font-bold text-indigo-700">Essential Task 1 Overview Opener:</div>
                <div className="italic text-slate-700">
                  "Overall, it is readily apparent that whilst category A experienced an exponential upward trajectory, category B witnessed a gradual decline over the specified time frame."
                </div>
              </div>
            </div>

            {/* Task 2 Essay Breakdown */}
            <div className="p-5 bg-indigo-50/50 border border-indigo-200 rounded-2xl space-y-3">
              <div className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
                Writing Task 2 (Essay - ২৫০ শব্দ, ৪০ মিনিট):
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                প্রশ্নে যে ধরণের এসে চাওয়া হয়েছে (Opinion, Discussion, Problem-Solution, Advantage-Disadvantage), ঠিক সেই কাঠামো অনুসরণ করুন।
              </p>

              <div className="p-4 bg-white rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="font-bold text-slate-900">ব্যান্ড ৭+ এর জন্য অপরিহার্য Cohesive Devices:</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Foremost among these is...',
                    'Conversely, it can be argued that...',
                    'To substantiate this view...',
                    'This is primarily attributable to...',
                    'In light of the evidence presented...',
                  ].map((phrase, pIdx) => (
                    <span key={pIdx} className="px-2 py-1 bg-slate-100 rounded text-slate-800 font-mono text-[11px]">
                      {phrase}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Speaking Module */}
      {activeModule === 'speaking' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  IELTS Speaking 3-Part Complete Guide & Cue Card Timer
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ১১ থেকে ১৪ মিনিটের ৩-পার্ট ইন্টারভিউ পরীক্ষা।
                </p>
              </div>
              <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-md">
                11-14 Minutes
              </span>
            </div>

            {/* Part 1, 2, 3 Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">Part 1: Introduction (4-5 mins)</div>
                <p className="text-slate-600">নিজের বাড়ি, পরিবার, পড়ালেখা বা শখ সম্পর্কিত পরিচিত প্রশ্ন। প্রতিটিতে ২-৩ বাক্যে উত্তর দিন।</p>
              </div>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
                <div className="font-bold text-amber-950">Part 2: Long Turn (3-4 mins)</div>
                <p className="text-slate-700">কিউ-কার্ডের উপর ১ মিনিট নোট প্রস্তুত করে একটানা ১.৫ থেকে ২ মিনিট কথা বলতে হবে।</p>
              </div>
              <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-200 space-y-1">
                <div className="font-bold text-indigo-950">Part 3: Discussion (4-5 mins)</div>
                <p className="text-slate-700">পার্ট ২-এর বিষয়ের উপর ভিত্তি করে সমাজ ও ভবিষ্যৎ সম্পর্কিত গভীর বিশ্লেষণধর্মী আলোচনা।</p>
              </div>
            </div>

            {/* Cue Card Simulator Box */}
            <div className="p-5 bg-amber-50/60 border border-amber-200 rounded-2xl space-y-3">
              <div className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                পরীক্ষার কিউ-কার্ড টপিক:
              </div>
              <h4 className="text-base sm:text-lg font-bold text-slate-900 font-english">
                "Describe a skill you learned that you found extremely useful."
              </h4>
              <div className="text-xs text-slate-700 space-y-1 pl-4 list-disc font-medium">
                <div>You should say:</div>
                <div>• What the skill was and when you learned it</div>
                <div>• How you learned it (who taught you or how you practiced)</div>
                <div>• What challenges you encountered while learning it</div>
                <div>• And explain why this skill has been so valuable in your life.</div>
              </div>
            </div>

            {/* Interactive 60-Second Countdown Timer */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center font-mono font-black text-2xl text-white shadow-lg">
                  {prepTime}s
                </div>
                <div>
                  <div className="text-sm font-bold">১ মিনিট প্রস্তুতি টাইমার (Preparation Time)</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {prepTime === 0 ? 'সময় শেষ! এখন ২ মিনিট কথা বলুন।' : 'নোটে পয়েন্টগুলো লিখে প্রস্তুতি নিন।'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isTimerRunning ? (
                  <button
                    onClick={handleStartTimer}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>টাইমার শুরু করুন</span>
                  </button>
                ) : (
                  <button
                    onClick={handlePauseTimer}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition"
                  >
                    <Pause className="w-3.5 h-3.5 fill-slate-950" />
                    <span>বিরতি (Pause)</span>
                  </button>
                )}
                <button
                  onClick={handleResetTimer}
                  className="flex items-center gap-1 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>রিসেট</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Band Score Simulator */}
      {activeModule === 'calculator' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                আইইএলটিএস ব্যান্ড স্কোর সিমুলেটর ও লক্ষ্য নির্ধারক
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                প্রতিটি স্কিলের সম্ভাব্য নম্বর পরিবর্তন করে দেখুন কীভাবে ওভারঅল ব্যান্ড স্কোর পরিবর্তিত হয়।
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Sliders */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Listening (৪০-এর মধ্যে সঠিক উত্তর): {listeningScore}</span>
                    <span className="text-indigo-600 font-mono">Band {lBand.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="40"
                    value={listeningScore}
                    onChange={e => setListeningScore(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Reading (৪০-এর মধ্যে সঠিক উত্তর): {readingScore}</span>
                    <span className="text-indigo-600 font-mono">Band {rBand.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="40"
                    value={readingScore}
                    onChange={e => setReadingScore(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Writing অনুমিত ব্যান্ড: {writingBand.toFixed(1)}</span>
                    <span className="text-indigo-600 font-mono">Band {writingBand.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="5.0"
                    max="9.0"
                    step="0.5"
                    value={writingBand}
                    onChange={e => setWritingBand(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Speaking অনুমিত ব্যান্ড: {speakingBand.toFixed(1)}</span>
                    <span className="text-indigo-600 font-mono">Band {speakingBand.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="5.0"
                    max="9.0"
                    step="0.5"
                    value={speakingBand}
                    onChange={e => setSpeakingBand(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </div>

              {/* Overall Estimated Score Display Card */}
              <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between shadow-xl">
                <div>
                  <span className="px-2.5 py-1 bg-indigo-500/30 text-indigo-200 text-xs font-bold rounded">
                    Overall Band Estimate
                  </span>
                  <div className="text-4xl sm:text-5xl font-black font-english text-emerald-400 mt-3">
                    Band {estimatedOverallBand}
                  </div>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {estimatedOverallBand >= 7.0
                      ? 'অসাধারণ! এই স্কোর বিশ্বের শীর্ষ ১০০টি বিশ্ববিদ্যালয়ের অধিকাংশ মাস্টার্স ও স্কলারশিপের যোগ্যতা পূরণ করে।'
                      : 'ভালো প্রচেষ্টা! রাইটিং ও রিডিং এ আরও একটু জোর দিলে সহজেই ব্যান্ড ৭.০ অর্জন সম্ভব।'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    L ({lBand}) • R ({rBand}) • W ({writingBand}) • S ({speakingBand})
                  </span>
                  <button
                    onClick={handleSaveMockToHistory}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg transition"
                  >
                    হিস্ট্রিতে সেভ করুন
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Study Planner Module */}
      {activeModule === 'study-plan' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-700">
              <Calendar className="w-4 h-4" />
              <span>IELTS Preparation Roadmap (Bangladeshi Learners)</span>
            </div>
            <h2 className="text-xl font-black text-slate-900">
              ৪ সপ্তাহ ও ৮ সপ্তাহের নিবিড় প্রস্তুতি রোডম্যাপ
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="font-bold text-indigo-900 text-sm">৪ সপ্তাহের নিবিড় রিভিশন রুটিন</div>
                <ul className="space-y-2 text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>সপ্তাহ ১:</strong> গ্রামার সংশোধন, টেন্স ও Agreement নির্ভুল করা, প্রতিদিন ২০টি একাডেমিক শব্দ।</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>সপ্তাহ ২:</strong> লিসেনিং ও রিডিং এর প্রশ্ন প্যাটার্ন অনুযায়ী প্রতিদিন ১টি ফুল সেট প্র্যাকটিস।</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>সপ্তাহ ৩:</strong> রাইটিং টাস্ক ১ ও ২ এর কাঠামো আয়ত্ত করা ও অন্তত ৬টি এসে লেখা।</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>সপ্তাহ ৪:</strong> ফুল টাইমড মক টেস্ট এবং ভুলের পুঙ্খানুপুঙ্খ ব্যবচ্ছেদ।</span>
                  </li>
                </ul>
              </div>

              <div className="p-5 bg-indigo-50/40 rounded-2xl border border-indigo-200 space-y-3">
                <div className="font-bold text-indigo-950 text-sm">দৈনিক ২ ঘণ্টার কার্যকর রুটিন</div>
                <div className="space-y-2 text-slate-700">
                  <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                    <span className="font-bold text-indigo-900">৩০ মিনিট:</span> রিডিং প্যাসেজ পড়া ও নতুন শব্দ নোটবুকে নেওয়া।
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                    <span className="font-bold text-indigo-900">৩০ মিনিট:</span> লিসেনিং পডকাস্ট বা সেকশন অনুশীলন।
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                    <span className="font-bold text-indigo-900">৪০ মিনিট:</span> রাইটিং এসে পরিকল্পনা ও ড্রাফট তৈরি।
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-indigo-100">
                    <span className="font-bold text-indigo-900">২০ মিনিট:</span> স্পিকিং স্টুডিওতে মুখে উচ্চারণ ও রেকর্ডিং প্র্যাকটিস।
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. Mock History Module */}
      {activeModule === 'mock-history' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">মক টেস্ট ফলাফল ও ব্যান্ড অগ্রগতি ইতিহাস</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                বিগত সময়ে সিমুলেটর ও মক টেস্টে পাওয়া ব্যান্ডের রেকর্ডসমূহ।
              </p>
            </div>

            {mockHistory.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                কোনো মক টেস্ট রেকর্ড সংরক্ষিত নেই। ব্যান্ড সিমুলেটরে গিয়ে সেভ করুন।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="p-3">তারিখ</th>
                      <th className="p-3">ক্যাটাগরি</th>
                      <th className="p-3">Listening</th>
                      <th className="p-3">Reading</th>
                      <th className="p-3">Writing</th>
                      <th className="p-3">Speaking</th>
                      <th className="p-3">Overall Band</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mockHistory.map(m => (
                      <tr key={m.id} className="hover:bg-slate-50/60">
                        <td className="p-3 font-mono text-slate-600">{m.date}</td>
                        <td className="p-3 uppercase font-bold text-indigo-700">{m.testType}</td>
                        <td className="p-3">{m.listeningBand.toFixed(1)}</td>
                        <td className="p-3">{m.readingBand.toFixed(1)}</td>
                        <td className="p-3">{m.writingBand.toFixed(1)}</td>
                        <td className="p-3">{m.speakingBand.toFixed(1)}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-extrabold rounded-md">
                            Band {m.overallBand.toFixed(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
