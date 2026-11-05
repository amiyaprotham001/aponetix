import React, { useState } from 'react';
import {
  BookOpen,
  Volume2,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  ChevronRight,
  Bookmark,
} from 'lucide-react';
import { speakEnglish } from '../../lib/audio';

export interface ReadingPassage {
  id: string;
  titleEn: string;
  titleBn: string;
  cefrLevel: string;
  recommendedMinutes: number;
  passageText: string;
  vocabularyGlossary: { word: string; meaningBn: string }[];
  questions: {
    id: string;
    type: string;
    promptEn: string;
    promptBn: string;
    options: string[];
    correctIndex: number;
    explanationBn: string;
  }[];
}

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'read-1',
    titleEn: 'Digital Bangladesh and Rural Connectivity',
    titleBn: 'ডিজিটাল বাংলাদেশ ও গ্রামীণ নেটওয়ার্ক সংযোগ',
    cefrLevel: 'A2',
    recommendedMinutes: 8,
    passageText: `Over the past decade, Bangladesh has experienced a profound digital transformation. Today, mobile internet and digital payment systems are widespread across both metropolitan cities and remote rural villages. 

Farmers in remote villages now use smartphones to monitor daily wholesale crop prices, connect directly with agricultural buyers, and receive expert veterinary guidance. This direct connectivity has substantially curtailed the influence of middlemen and augmented farmers' household incomes. 

Furthermore, community digital centers provide citizens with indispensable birth registrations, passport applications, and educational services without requiring arduous travel to distant district headquarters.`,
    vocabularyGlossary: [
      { word: 'profound', meaningBn: 'গভীর বা সুদূরপ্রসারী' },
      { word: 'curtailed', meaningBn: 'হ্রাস করেছে বা কমিয়েছে' },
      { word: 'augmented', meaningBn: 'বৃদ্ধি করেছে' },
      { word: 'indispensable', meaningBn: 'অপরিহার্য' },
    ],
    questions: [
      {
        id: 'rq-1',
        type: 'Main Idea',
        promptEn: 'What is the main topic of the reading passage?',
        promptBn: 'অনুচ্ছেদটির মূল বিষয়বস্তু কী?',
        options: [
          'The history of agricultural trade in South Asia',
          'How digital connectivity is transforming rural life and farming in Bangladesh',
          'Problems faced by telecommunication companies in cities',
          'The procedure of applying for international passports',
        ],
        correctIndex: 1,
        explanationBn: 'পুরো অনুচ্ছেদটি জুড়ে আলোচনা করা হয়েছে কীভাবে মোবাইল ইন্টারনেট ও ডিজিটাল সংযোগ বাংলাদেশের গ্রামীণ মানুষের জীবনমান ও কৃষি ক্ষেত্রে পরিবর্তন এনেছে।',
      },
      {
        id: 'rq-2',
        type: 'Detail Question',
        promptEn: 'How has mobile connectivity benefited rural farmers?',
        promptBn: 'মোবাইল সংযোগ গ্রামীণ কৃষকদের কীভাবে উপকৃত করেছে?',
        options: [
          'By providing free seeds and fertilizers',
          'By eliminating the need to harvest crops manually',
          'By reducing the influence of middlemen and checking crop prices directly',
          'By sending their children to overseas universities for free',
        ],
        correctIndex: 2,
        explanationBn: 'অনুচ্ছেদের ২য় প্যারায় সরাসরি বলা হয়েছে: "curtailed the influence of middlemen and augmented farmers\' household incomes"।',
      },
    ],
  },
  {
    id: 'read-2',
    titleEn: 'The Eco-Friendly Potential of Jute (Golden Fiber)',
    titleBn: 'সোনালী আঁশ পাটের পরিবেশবান্ধব সম্ভাবনা',
    cefrLevel: 'B1',
    recommendedMinutes: 10,
    passageText: `As global environmental awareness mounts, the worldwide demand for biodegradable alternatives to synthetic plastics has reached an unprecedented peak. Jute, traditionally revered as the "Golden Fiber" of Bangladesh, is emerging as an eco-conscious replacement in packaging, geotextiles, and fashion.

Unlike non-degradable petroleum-based polymers, jute decomposes naturally within a matter of months, enriching rather than contaminating soil vitality. Innovative Bangladeshi scientists have successfully engineered "Sonali Bag"—a plant-based, water-soluble, biodegradable poly-bag derived from processed jute cellulose.

If scaled with adequate capital investment and modern manufacturing infrastructure, jute could not only revive historical industrial mills but also position Bangladesh as a global vanguard of sustainable packaging solutions.`,
    vocabularyGlossary: [
      { word: 'biodegradable', meaningBn: 'প্রাকৃতিকভাবে পচনশীল' },
      { word: 'unprecedented', meaningBn: 'অভূতপূর্ব' },
      { word: 'contaminating', meaningBn: 'দূষিত করা' },
      { word: 'vanguard', meaningBn: 'অগ্রদূত' },
    ],
    questions: [
      {
        id: 'rq-3',
        type: 'Inference',
        promptEn: 'Why is the "Sonali Bag" considered environmentally superior to conventional plastic bags?',
        promptBn: '"সোনালী ব্যাগ" কেন প্রচলিত প্লাস্টিক ব্যাগের তুলনায় পরিবেশগতভাবে শ্রেয়?',
        options: [
          'Because it is imported from European laboratories',
          'Because it is biodegradable, water-soluble, and made from natural jute cellulose',
          'Because it is heavier and much more expensive to produce',
          'Because it can only be used once before burning',
        ],
        correctIndex: 1,
        explanationBn: 'অনুচ্ছেদে স্পষ্টভাবে উল্লেখ আছে যে সোনালী ব্যাগ প্রাকৃতিকভাবে পচনশীল (biodegradable) এবং পাটের সেলুলোজ থেকে তৈরি।',
      },
    ],
  },
];

export const ReadingAcademyView: React.FC = () => {
  const [activePassageId, setActivePassageId] = useState(READING_PASSAGES[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const activePassage = READING_PASSAGES.find(p => p.id === activePassageId) || READING_PASSAGES[0];

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
  };

  return (
    <div className="space-y-8 py-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
          <BookOpen className="w-4 h-4 text-emerald-600" />
          <span>রিডিং একাডেমি ও কম্প্রিহেনশন</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          Reading Academy
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          গ্রেডেড অনুচ্ছেদ পাঠ, কন্টেক্সচুয়াল ভোকাবুলারি এবং আইইএলটিএস স্টাইল প্রশ্ন-উত্তর অনুশীলন।
        </p>
      </div>

      {/* Passage Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {READING_PASSAGES.map(p => (
          <button
            key={p.id}
            onClick={() => {
              setActivePassageId(p.id);
              setAnswers({});
            }}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition flex items-center gap-2 ${
              activePassageId === p.id
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>{p.titleEn}</span>
            <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded">
              {p.cefrLevel}
            </span>
          </button>
        ))}
      </div>

      {/* Main Passage & Reader */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-black text-slate-900 font-english">
              {activePassage.titleEn}
            </h2>
            <h3 className="text-sm font-bold text-emerald-700 mt-0.5">
              {activePassage.titleBn}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>আনুমানিক সময়: {activePassage.recommendedMinutes} মিনিট</span>
          </div>
        </div>

        {/* Passage Text */}
        <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 font-english text-sm sm:text-base text-slate-800 leading-relaxed space-y-4 font-normal">
          {activePassage.passageText.split('\n\n').map((paragraph, pIdx) => (
            <p key={pIdx}>{paragraph}</p>
          ))}
        </div>

        {/* Vocabulary in Context Glossary */}
        <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-2">
          <div className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>অনুচ্ছেদের গুরুত্বপূর্ণ শব্দার্থ (Vocabulary in Context):</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {activePassage.vocabularyGlossary.map((g, gIdx) => (
              <div
                key={gIdx}
                className="px-3 py-1 bg-white border border-emerald-200 rounded-xl text-xs flex items-center gap-1.5"
              >
                <strong className="font-english text-slate-900">{g.word}:</strong>
                <span className="text-emerald-900">{g.meaningBn}</span>
                <button
                  onClick={() => speakEnglish(g.word)}
                  className="text-slate-400 hover:text-emerald-700"
                  title="শুনুন"
                >
                  <Volume2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Comprehension Questions */}
        <div className="space-y-6 pt-4 border-t border-slate-100">
          <h4 className="text-base font-bold text-slate-900">
            কম্প্রিহেনশন প্রশ্নমালা ({activePassage.questions.length} টি প্রশ্ন):
          </h4>

          {activePassage.questions.map((q, qIndex) => {
            const chosen = answers[q.id];
            const isAnswered = chosen !== undefined;

            return (
              <div key={q.id} className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase">
                    প্রশ্ন #{qIndex + 1} ({q.type})
                  </span>
                </div>

                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-slate-900 font-english">
                    {q.promptEn}
                  </div>
                  <div className="text-xs text-emerald-800 font-medium">
                    {q.promptBn}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isCorrect = optIdx === q.correctIndex;

                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        className={`w-full p-3 rounded-xl border text-xs font-semibold text-left transition flex items-center justify-between ${
                          isAnswered
                            ? isCorrect
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : isSelected
                              ? 'bg-rose-50 text-rose-800 border-rose-300'
                              : 'bg-white text-slate-600 border-slate-200 opacity-60'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className="font-english">{opt}</span>
                        {isAnswered && isCorrect && <CheckCircle2 className="w-4 h-4 text-white" />}
                        {isAnswered && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-600" />}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed">
                    💡 <strong>ব্যাখ্যা:</strong> {q.explanationBn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
