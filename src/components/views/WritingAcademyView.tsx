import React, { useState } from 'react';
import {
  Edit3,
  Bookmark,
  CheckCircle2,
  Sparkles,
  FileText,
  AlertCircle,
  Clock,
  Check,
  Award,
  ChevronRight,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { StorageService } from '../../lib/storage';

export interface WritingPrompt {
  id: string;
  category: 'Email' | 'IELTS Task 1' | 'IELTS Task 2' | 'Paragraph';
  titleEn: string;
  titleBn: string;
  targetWords: number;
  promptDescription: string;
  modelAnswer: string;
  checklist: string[];
}

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'write-email',
    category: 'Email',
    titleEn: 'Formal Job Application Email',
    titleBn: 'চাকরির আবেদনের ফর্মাল ইমেইল রচনা',
    targetWords: 150,
    promptDescription:
      'Write a formal email applying for a Junior Frontend Developer or Project Executive position at a technology firm in Dhaka. Mention your qualifications, relevant experience, and enthusiasm for the role.',
    modelAnswer: `Dear Hiring Manager,

I am writing to express my enthusiastic interest in the Junior Frontend Developer position recently advertised by your esteemed company. With a strong academic background in Computer Science and hands-on experience building accessible, responsive web applications using React and modern CSS, I am confident in my capacity to add immediate value to your technical team.

During my previous internship, I actively collaborated on developing client-facing portals, where I successfully optimized user interfaces and resolved cross-browser compatibility issues. Furthermore, I have developed proficient communication skills in both English and Bengali, enabling seamless collaboration with multidisciplinary stakeholders.

I would welcome the opportunity to discuss how my qualifications align with your organizational goals in an interview. Thank you for your time and consideration.

Sincerely,
Tanvir Ahmed`,
    checklist: [
      'সঠিক Salutation (Dear Hiring Manager / Dear Mr. Smith) ব্যবহার করেছেন কি না।',
      'প্রথম প্যারাগ্রাফে সরাসরি পদের নাম ও উদ্দেশ্য উল্লেখ করেছেন কি না।',
      'প্রাসঙ্গিক দক্ষতা ও অভিজ্ঞতার সংক্ষিপ্ত সুনির্দিষ্ট বিবরণ দিয়েছেন কি না।',
      'সৌজন্যমূলক সমাপনী (Sincerely / Best regards) যুক্ত করেছেন কি না।',
    ],
  },
  {
    id: 'write-ielts-task2',
    category: 'IELTS Task 2',
    titleEn: 'IELTS Essay: Remote Work vs Office Culture',
    titleBn: 'আইইএলটিএস এসে: রিমোট ওয়ার্ক বনাম অফিস সংস্কৃতি',
    targetWords: 250,
    promptDescription:
      'Nowadays, an increasing number of people work remotely from home rather than in a traditional office. Do the advantages of this trend outweigh its disadvantages?',
    modelAnswer: `In recent years, advancements in telecommunication and digital infrastructure have precipitated a marked shift toward remote employment. While home-based work poses certain communication challenges and risks employee isolation, I firmly contend that its substantial benefits regarding flexibility, reduced commuting time, and enhanced productivity far outweigh these drawbacks.

On the one hand, remote work can occasionally erode corporate cohesion. In the absence of spontaneous face-to-face interactions, team members may experience psychological isolation or encounter misunderstandings during complex project handovers. 

Nevertheless, the merits of remote working are undeniable. Foremost among these is the eradication of grueling daily commutes, which saves workers hundreds of hours annually and alleviates traffic congestion in bustling metropolises like Dhaka. Moreover, flexible hours empower individuals to strike a healthier equilibrium between professional duties and familial obligations.

In conclusion, although remote working requires intentional strategies to preserve team connectivity, its overwhelming advantages in terms of personal well-being and productivity confirm that it represents a profoundly positive evolution in global workplace culture.`,
    checklist: [
      'প্রশ্নটি সুন্দরভাবে Paraphrase করে স্পষ্ট Thesis Statement দিয়েছেন কি না।',
      'উভয় দিক বিবেচনা করে নিজের অবস্থান জোরালোভাবে উপস্থাপন করেছেন কি না।',
      'যৌক্তিক লিঙ্কিং ওয়ার্ডস (On the one hand, Nevertheless, Foremost) ব্যবহার করেছেন কি না।',
      'ন্যূনতম ২৫০ শব্দ সম্পন্ন হয়েছে কি না।',
    ],
  },
  {
    id: 'write-paragraph',
    category: 'Paragraph',
    titleEn: 'Opinion: The Rise of Renewable Energy in Bangladesh',
    titleBn: 'মতামত প্যারাগ্রাফ: বাংলাদেশে নবায়নযোগ্য জ্বালানির সম্ভাবনা',
    targetWords: 120,
    promptDescription:
      'Write a unified paragraph discussing why Bangladesh should expand solar and renewable energy sources. Focus on topic sentence, supporting facts, and concluding takeaway.',
    modelAnswer: `Transitioning toward solar and renewable energy is imperative for the sustainable economic development of Bangladesh. As a riverine nation highly vulnerable to global climate volatility and rising fossil fuel costs, embracing solar power provides both environmental stability and energy independence. Decentralized solar home systems and solar-powered irrigation pumps have already transformed remote villages by supplying continuous electricity and lowering operational expenditures for rural farmers. Consequently, deliberate state policies and incentives that stimulate renewable infrastructure investment will ensure long-term energy security for future generations.`,
    checklist: [
      'স্পষ্ট Topic Sentence দিয়ে প্যারাগ্রাফ শুরু হয়েছে কি না।',
      'অন্তত ২টি সুনির্দিষ্ট সহায়ক যুক্তি ও উদাহরণ দিয়েছেন কি না।',
      'একটি জোরালো Concluding Sentence দিয়ে শেষ হয়েছে কি না।',
    ],
  },
];

interface WritingAnalysisResult {
  wordCount: number;
  targetMet: boolean;
  estimatedBand: string;
  strengths: string[];
  improvements: string[];
  vocabularyUpgrades: { original: string; suggested: string; reasonBn: string }[];
  cohesionScore: number;
}

export const WritingAcademyView: React.FC = () => {
  const [activePromptId, setActivePromptId] = useState(WRITING_PROMPTS[0].id);
  const [userText, setUserText] = useState('');
  const [showModel, setShowModel] = useState(false);
  const [savedAlert, setSavedAlert] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<WritingAnalysisResult | null>(null);

  const activePrompt = WRITING_PROMPTS.find(p => p.id === activePromptId) || WRITING_PROMPTS[0];

  const wordCount = userText.trim() ? userText.trim().split(/\s+/).length : 0;

  const handleAnalyzeText = () => {
    if (!userText.trim()) return;

    const words = userText.trim().split(/\s+/);
    const count = words.length;
    const targetMet = count >= activePrompt.targetWords;

    // Detect cohesive linkers
    const linkers = [
      'furthermore',
      'moreover',
      'however',
      'nevertheless',
      'consequently',
      'on the one hand',
      'on the other hand',
      'in addition',
      'foremost',
      'in conclusion',
      'therefore',
      'for instance',
      'specifically',
    ];
    const textLower = userText.toLowerCase();
    const foundLinkers = linkers.filter(l => textLower.includes(l));

    // Detect basic vocabulary that can be elevated
    const upgrades: WritingAnalysisResult['vocabularyUpgrades'] = [];
    if (textLower.includes('very big')) {
      upgrades.push({ original: 'very big', suggested: 'substantial / immense', reasonBn: 'একাডেমিক লেখায় informal "very big" পরিহার করুন।' });
    }
    if (textLower.includes('help')) {
      upgrades.push({ original: 'help', suggested: 'facilitate / assist', reasonBn: '"Facilitate" বা "Assist" ব্যবহারে লেক্সিক্যাল রিসোর্স বৃদ্ধি পায়।' });
    }
    if (textLower.includes('good')) {
      upgrades.push({ original: 'good', suggested: 'beneficial / advantageous', reasonBn: '"Good" এর পরিবর্তে সুনির্দিষ্ট ইতিবাচক বিশেষণ ব্যবহার করুন।' });
    }
    if (textLower.includes('bad')) {
      upgrades.push({ original: 'bad', suggested: 'detrimental / adverse', reasonBn: '"Detrimental" শব্দটি ব্যান্ড ৭+ মানের উপযোগী।' });
    }

    const strengths: string[] = [];
    const improvements: string[] = [];

    if (targetMet) {
      strengths.push(`শব্দ সংখ্যা লক্ষ্যমাত্রা সম্পন্ন হয়েছে (${count}/${activePrompt.targetWords} শব্দ)।`);
    } else {
      improvements.push(`শব্দ সংখ্যা এখনও লক্ষ্যমাত্রার চেয়ে কম (${count}/${activePrompt.targetWords} শব্দ)। আরও বিস্তারিত যুক্তি ও উদাহরণ দিন।`);
    }

    if (foundLinkers.length >= 3) {
      strengths.push(`যৌক্তিক ট্রানজিশনাল লিঙ্কার (${foundLinkers.slice(0, 3).join(', ')}) এর প্রশংসনীয় প্রয়োগ।`);
    } else {
      improvements.push('অনুচ্ছেদে বা প্যারার মাঝে আরও কিছু লিঙ্কিং শব্দ (যেমন: Furthermore, In contrast, Consequently) যুক্ত করুন।');
    }

    if (userText.includes('\n\n')) {
      strengths.push('প্যারাগ্রাফ বিন্যাস স্পষ্ট এবং দৃষ্টিগ্রাহ্য।');
    } else if (activePrompt.category.includes('IELTS') || activePrompt.category === 'Email') {
      improvements.push('লেখাটিকে স্পষ্ট ২-৩টি আলাদা প্যারাগ্রাফে বিভক্ত করুন (Introduction, Body Paragraphs, Conclusion)।');
    }

    // Estimate band
    let estimatedBand = 'Band 6.0 - 6.5 (Competent)';
    if (targetMet && foundLinkers.length >= 3 && userText.includes('\n\n')) {
      estimatedBand = 'Band 7.0 - 7.5 (Good User)';
    } else if (!targetMet) {
      estimatedBand = 'Band 5.0 - 5.5 (Developing)';
    }

    setAnalysisResult({
      wordCount: count,
      targetMet,
      estimatedBand,
      strengths,
      improvements,
      vocabularyUpgrades: upgrades,
      cohesionScore: Math.min(100, Math.round((foundLinkers.length / 4) * 100)),
    });

    confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
  };

  const handleSaveDraft = () => {
    if (!userText.trim()) return;
    StorageService.addToNotebook({
      entryType: 'sentence',
      title: `Draft: ${activePrompt.titleEn}`,
      translationBn: activePrompt.titleBn,
      notes: userText,
      tags: ['WritingDraft', activePrompt.category],
    });
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 2500);
  };

  return (
    <div className="space-y-8 py-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
          <Edit3 className="w-4 h-4 text-indigo-600" />
          <span>রাইটিং একাডেমি ও এসে প্ল্যানার</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          Writing Academy
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          ফর্মাল ইমেইল, প্যারাগ্রাফ ও আইইএলটিএস এসে রচনার কাঠামো, মডেল উত্তর, স্বয়ংক্রিয় রুব্রিক অ্যানালাইসিস।
        </p>
      </div>

      {savedAlert && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>আপনার ড্রাফট ব্যক্তিগত নোটবুকে সফলভাবে সংরক্ষিত হয়েছে!</span>
        </div>
      )}

      {/* Prompt Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {WRITING_PROMPTS.map(p => (
          <button
            key={p.id}
            onClick={() => {
              setActivePromptId(p.id);
              setShowModel(false);
              setAnalysisResult(null);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition flex items-center gap-2 ${
              activePromptId === p.id
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>{p.titleEn}</span>
            <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-800 text-[10px] rounded">
              {p.category}
            </span>
          </button>
        ))}
      </div>

      {/* Active Writing Workspace */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        {/* Prompt Card */}
        <div className="p-5 bg-indigo-50/50 border border-indigo-200 rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
              রাইটিং টাস্ক নির্দেশিকা (Prompt):
            </span>
            <span className="text-xs font-semibold text-indigo-700">
              টার্গেট দৈর্ঘ্য: {activePrompt.targetWords}+ শব্দ
            </span>
          </div>
          <p className="text-sm font-bold font-english text-slate-900 leading-relaxed">
            {activePrompt.promptDescription}
          </p>
        </div>

        {/* Text Area Workspace */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>আপনার উত্তর লিখুন:</span>
            <span
              className={`font-mono font-bold ${
                wordCount >= activePrompt.targetWords ? 'text-emerald-600' : 'text-slate-500'
              }`}
            >
              শব্দ সংখ্যা: {wordCount} / {activePrompt.targetWords}
            </span>
          </div>

          <textarea
            rows={10}
            value={userText}
            onChange={e => setUserText(e.target.value)}
            placeholder="Start typing your response in English here..."
            className="w-full p-4 border border-slate-300 rounded-2xl font-english text-sm leading-relaxed focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-inner"
          />
        </div>

        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowModel(!showModel)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4 text-slate-500" />
              <span>{showModel ? 'মডেল উত্তর লুকান' : 'প্রমিত মডেল উত্তর দেখুন'}</span>
            </button>

            <button
              disabled={!userText.trim()}
              onClick={handleAnalyzeText}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>বিশ্লেষণ ও মূল্যায়ন (Evaluate Essay)</span>
            </button>
          </div>

          <button
            disabled={!userText.trim()}
            onClick={handleSaveDraft}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
          >
            <Bookmark className="w-4 h-4" />
            <span>নোটবুকে সংরক্ষণ</span>
          </button>
        </div>

        {/* Automated Essay Evaluation Feedback Banner */}
        {analysisResult && (
          <div className="p-6 bg-slate-900 text-white rounded-3xl space-y-4 shadow-xl animate-fadeIn">
            <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-sm text-slate-100">স্বয়ংক্রিয় এসে মূল্যায়ন রিপোর্ট (Evaluation Report)</span>
              </div>
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 font-extrabold text-xs rounded-lg border border-emerald-500/30">
                {analysisResult.estimatedBand}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>ইতিবাচক শক্তিমত্তা (Strengths):</span>
                </div>
                <ul className="space-y-1.5 text-slate-200 pl-4 list-disc">
                  {analysisResult.strengths.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-amber-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  <span>উন্নয়নের ক্ষেত্রসমূহ (Areas for Improvement):</span>
                </div>
                <ul className="space-y-1.5 text-slate-200 pl-4 list-disc">
                  {analysisResult.improvements.map((imp, idx) => (
                    <li key={idx}>{imp}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Vocabulary Upgrades */}
            {analysisResult.vocabularyUpgrades.length > 0 && (
              <div className="p-3 bg-slate-800 rounded-xl space-y-2 text-xs pt-3">
                <div className="font-bold text-indigo-300">শব্দভাণ্ডার সমৃদ্ধকরণ সুপারিশ (Vocabulary Upgrades):</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {analysisResult.vocabularyUpgrades.map((u, uIdx) => (
                    <div key={uIdx} className="p-2 bg-slate-900 rounded-lg border border-slate-700">
                      <div>
                        <span className="line-through text-rose-400 mr-2">"{u.original}"</span>
                        <span className="font-bold text-emerald-400 font-english">→ "{u.suggested}"</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{u.reasonBn}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800">
              * সতর্কতা: এই মূল্যায়নটি অ্যালগরিদমিক নির্দেশিকা। এটি কোনো অফিশিয়াল পরীক্ষক সনদ বা গ্যারান্টি নয়।
            </div>
          </div>
        )}

        {/* Model Answer Preview */}
        {showModel && (
          <div className="p-6 bg-slate-900 text-slate-200 rounded-2xl space-y-3 font-english text-xs sm:text-sm leading-relaxed animate-fadeIn">
            <div className="text-xs font-bold text-emerald-400 uppercase font-sans tracking-wider">
              মডেল উত্তর (High-Band Benchmark Model):
            </div>
            <div className="whitespace-pre-line text-slate-100">{activePrompt.modelAnswer}</div>
          </div>
        )}

        {/* Self-Review Checklist */}
        <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>জমা দেওয়ার পূর্বের আত্ম-মূল্যায়ন চেকলিস্ট (Self-Review Checklist):</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 pl-5 list-disc">
            {activePrompt.checklist.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
