import React, { useState } from 'react';
import {
  Volume2,
  Play,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { speakEnglish } from '../../lib/audio';

export interface ListeningLesson {
  id: string;
  titleEn: string;
  titleBn: string;
  level: string;
  audioText: string;
  transcriptBn: string;
  comprehensionQuiz: {
    questionEn: string;
    questionBn: string;
    options: string[];
    correctIndex: number;
    explanationBn: string;
  };
  minimalPairs: { pair: string; ipaA: string; ipaB: string; noteBn: string }[];
}

export const LISTENING_LESSONS: ListeningLesson[] = [
  {
    id: 'lis-1',
    titleEn: 'Arrival at Hazrat Shahjalal International Airport',
    titleBn: 'বিমানবন্দরে আগমন ও কাস্টমস কথোপকথন',
    level: 'A2',
    audioText: 'Good morning. Welcome to Dhaka. May I please see your passport and boarding pass? Thank you. What is the main purpose of your visit to Bangladesh? I am here to visit my family and explore the historical sights.',
    transcriptBn: 'শুভ সকাল। ঢাকায় স্বাগতম। আমি কি আপনার পাসপোর্ট এবং বোর্ডিং পাস দেখতে পারি? ধন্যবাদ। আপনার বাংলাদেশ ভ্রমণের মূল উদ্দেশ্য কী? আমি এখানে পরিবার দেখতে এবং ঐতিহাসিক স্থানগুলো ঘুরে দেখতে এসেছি।',
    comprehensionQuiz: {
      questionEn: 'What is the traveler\'s primary purpose for visiting Bangladesh?',
      questionBn: 'ভ্রমণকারীর বাংলাদেশ ভ্রমণের মূল উদ্দেশ্য কী?',
      options: [
        'To attend an international business conference',
        'To visit family and explore historical sights',
        'To study at a university in Dhaka',
        'To conduct medical research',
      ],
      correctIndex: 1,
      explanationBn: 'অডিওতে যাত্রী সরাসরি উল্লেখ করেছেন: "I am here to visit my family and explore the historical sights।"',
    },
    minimalPairs: [
      {
        pair: 'Ship /ʃɪp/ vs Sheep /ʃiːp/',
        ipaA: 'Short /ɪ/',
        ipaB: 'Long /iː/',
        noteBn: 'জাহাজ (Ship) এ শর্ট ভাওয়েল এবং ভেড়া (Sheep) এ লম্বা টেনে উচ্চারণ করতে হয়।',
      },
      {
        pair: 'Live /lɪv/ vs Leave /liːv/',
        ipaA: 'Short /ɪ/',
        ipaB: 'Long /iː/',
        noteBn: 'বাস করা (Live) এবং বিদায় নেওয়া (Leave) এর মধ্যে দৈর্ঘ্যের পার্থক্য লক্ষ্য করুন।',
      },
    ],
  },
  {
    id: 'lis-2',
    titleEn: 'Job Interview: Self Introduction & Professional Goals',
    titleBn: 'চাকরির ইন্টারভিউ: পরিচয় ও ক্যারিয়ার লক্ষ্য',
    level: 'B1',
    audioText: 'Thank you for giving me this opportunity. My name is Asif. Over the past four years, I have worked as a software developer, where I specialized in building user-friendly web applications. In the next three years, my goal is to lead a dedicated technical team and contribute to large-scale digital transformation.',
    transcriptBn: 'আমাকে এই সুযোগ দেওয়ার জন্য ধন্যবাদ। আমার নাম আসিফ। বিগত চার বছর ধরে আমি সফটওয়্যার ডেভেলপার হিসেবে কাজ করেছি, যেখানে ইউজার-ফ্রেন্ডলি ওয়েব অ্যাপ্লিকেশন তৈরিতে আমার বিশেষত্ব ছিল। আগামী তিন বছরে আমার লক্ষ্য হলো একটি প্রযুক্তি টিম পরিচালনা করা এবং বড় মাপের ডিজিটাল রূপান্তরে অবদান রাখা।',
    comprehensionQuiz: {
      questionEn: 'How long has Asif been working as a software developer?',
      questionBn: 'আসিফ কত বছর ধরে সফটওয়্যার ডেভেলপার হিসেবে কাজ করছেন?',
      options: ['Two years', 'Three years', 'Four years', 'Five years'],
      correctIndex: 2,
      explanationBn: 'আসিফ বলেছেন: "Over the past four years, I have worked as a software developer..."',
    },
    minimalPairs: [
      {
        pair: 'Lead /liːd/ vs Lid /lɪd/',
        ipaA: 'Long /iː/',
        ipaB: 'Short /ɪ/',
        noteBn: 'নেতৃত্ব দেওয়া (Lead) এবং পাত্রের ঢাকনা (Lid)।',
      },
    ],
  },
];

export const ListeningLabView: React.FC = () => {
  const [activeLessonId, setActiveLessonId] = useState(LISTENING_LESSONS[0].id);
  const [playbackRate, setPlaybackRate] = useState(0.85);
  const [showTranscript, setShowTranscript] = useState(false);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);

  const activeLesson = LISTENING_LESSONS.find(l => l.id === activeLessonId) || LISTENING_LESSONS[0];

  const handlePlayAudio = (text?: string) => {
    speakEnglish(text || activeLesson.audioText, { rate: playbackRate });
  };

  return (
    <div className="space-y-8 py-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 flex items-center gap-1.5">
          <Volume2 className="w-4 h-4 text-teal-600" />
          <span>লিসেনিং ও প্রোনান্সিয়েশন ল্যাব</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          Listening & Pronunciation Lab
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          প্রাকৃতিক গতিতে ইংরেজি শুনে বোঝার সক্ষমতা অর্জন এবং সঠিক সাউন্ড ও স্ট্রেস অনুশীলন।
        </p>
      </div>

      {/* Lesson Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {LISTENING_LESSONS.map(l => (
          <button
            key={l.id}
            onClick={() => {
              setActiveLessonId(l.id);
              setShowTranscript(false);
              setQuizSelected(null);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
              activeLessonId === l.id
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>{l.titleEn}</span>
            <span className="ml-2 px-1.5 py-0.5 bg-teal-500/20 text-teal-300 text-[10px] rounded">
              {l.level}
            </span>
          </button>
        ))}
      </div>

      {/* Main Audio Player Controller Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-xl font-black text-slate-900 font-english">
              {activeLesson.titleEn}
            </h3>
            <h4 className="text-sm font-bold text-teal-700 mt-0.5">
              {activeLesson.titleBn}
            </h4>
          </div>

          {/* Speed Controls */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold self-start sm:self-auto">
            <span className="text-slate-500 text-[10px] px-2 flex items-center gap-1">
              <Sliders className="w-3 h-3" /> গতি:
            </span>
            {[
              { rate: 0.75, label: '0.75x' },
              { rate: 0.88, label: '1.0x (স্বাভাবিক)' },
              { rate: 1.15, label: '1.25x' },
            ].map(spd => (
              <button
                key={spd.rate}
                onClick={() => setPlaybackRate(spd.rate)}
                className={`px-2.5 py-1 rounded-lg transition ${
                  playbackRate === spd.rate ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {spd.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio Action Buttons */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-6 sm:p-8 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-xs text-teal-300 font-bold uppercase tracking-wider">
              অডিও ট্র্যাক • Native Speech Simulation
            </div>
            <div className="text-sm text-slate-300">
              প্রথমে চোখ বন্ধ করে মনোযোগ দিয়ে অডিওটি শুনুন, এরপর কুইজের উত্তর দিন।
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handlePlayAudio()}
              className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition flex items-center gap-2 shadow-md"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>সম্পূর্ণ অডিও শুনুন</span>
            </button>
          </div>
        </div>

        {/* Transcript Reveal Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowTranscript(!showTranscript)}
              className="flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-900 transition"
            >
              {showTranscript ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{showTranscript ? 'ট্রান্সক্রিপ্ট লুকিয়ে রাখুন (Hide Transcript)' : 'লিসেনিং ট্রান্সক্রিপ্ট ও বাংলা অনুবাদ দেখুন'}</span>
            </button>
          </div>

          {showTranscript && (
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 animate-fadeIn">
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">English Transcript:</div>
                <p className="text-sm font-english text-slate-900 leading-relaxed font-semibold">
                  "{activeLesson.audioText}"
                </p>
              </div>
              <div className="space-y-1 pt-2 border-t border-slate-200">
                <div className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">বাংলা অনুবাদ:</div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {activeLesson.transcriptBn}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Minimal Pairs Pronunciation Section */}
        {activeLesson.minimalPairs && (
          <div className="space-y-3 pt-2">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>বাংলাদেশী শিক্ষার্থীদের উচ্চারণ সচেতনতা (Minimal Pairs & Vowel Length):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeLesson.minimalPairs.map((p, pIdx) => (
                <div key={pIdx} className="p-3.5 bg-teal-50/50 border border-teal-200 rounded-xl space-y-1">
                  <div className="font-bold text-sm text-teal-950 font-english flex items-center justify-between">
                    <span>{p.pair}</span>
                    <button
                      onClick={() => speakEnglish(p.pair.split('vs')[0])}
                      className="p-1 text-teal-700 hover:text-teal-900"
                      title="শুনুন"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-xs text-slate-600">{p.noteBn}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Listening Comprehension Quiz */}
        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <HelpCircle className="w-4 h-4 text-teal-600" />
            <span>লিসেনিং কম্প্রিহেনশন কুইজ (Comprehension Check):</span>
          </div>

          <div className="space-y-1">
            <div className="text-sm font-bold text-slate-900 font-english">
              {activeLesson.comprehensionQuiz.questionEn}
            </div>
            <div className="text-xs text-teal-800 font-medium">
              {activeLesson.comprehensionQuiz.questionBn}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {activeLesson.comprehensionQuiz.options.map((opt, optIdx) => {
              const isSelected = quizSelected === optIdx;
              const isCorrect = optIdx === activeLesson.comprehensionQuiz.correctIndex;

              return (
                <button
                  key={optIdx}
                  onClick={() => setQuizSelected(optIdx)}
                  className={`w-full p-3.5 rounded-xl border text-xs font-semibold text-left transition flex items-center justify-between ${
                    quizSelected !== null
                      ? isCorrect
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : isSelected
                        ? 'bg-rose-50 text-rose-800 border-rose-300'
                        : 'bg-white text-slate-600 border-slate-200 opacity-60'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="font-english">{opt}</span>
                  {quizSelected !== null && isCorrect && <CheckCircle2 className="w-4 h-4 text-white" />}
                  {quizSelected !== null && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-600" />}
                </button>
              );
            })}
          </div>

          {quizSelected !== null && (
            <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed">
              💡 <strong>বিশ্লেষণ:</strong> {activeLesson.comprehensionQuiz.explanationBn}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
