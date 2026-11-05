import React, { useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Award,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Bookmark,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { LessonContent, QuizQuestion } from '../../types';
import { QuestionSubmission, QuizEvaluationResult } from '../../lib/scoring';
import { StorageService } from '../../lib/storage';
import { speakEnglish } from '../../lib/audio';
import { submitQuiz } from '../../lib/quizClient';

interface LessonPlayerViewProps {
  lesson: LessonContent;
  onBack: () => void;
  onLessonCompleted: (lessonId: string, scorePercent: number) => void;
}

const renderInlineMarkdown = (text: string): React.ReactNode[] => {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
};

const TheoryMarkdown: React.FC<{ content: string }> = ({ content }) => (
  <div className="space-y-3 text-sm sm:text-base">
    {content.split(/\r?\n/).map((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={index} className="h-1" />;
      if (trimmed.startsWith('#### ')) {
        return <h5 key={index} className="font-bold text-slate-900">{renderInlineMarkdown(trimmed.slice(5))}</h5>;
      }
      if (trimmed.startsWith('### ')) {
        return <h4 key={index} className="text-base sm:text-lg font-bold text-slate-900">{renderInlineMarkdown(trimmed.slice(4))}</h4>;
      }
      if (trimmed.startsWith('- ')) {
        return <div key={index} className="flex gap-2 pl-3"><span aria-hidden="true">•</span><span>{renderInlineMarkdown(trimmed.slice(2))}</span></div>;
      }
      const numbered = trimmed.match(/^\d+\.\s+(.*)$/);
      if (numbered) {
        return <div key={index} className="flex gap-2 pl-3"><span className="font-semibold">{trimmed.split('.')[0]}.</span><span>{renderInlineMarkdown(numbered[1])}</span></div>;
      }
      return <p key={index} className="leading-7">{renderInlineMarkdown(trimmed)}</p>;
    })}
  </div>
);

export const LessonPlayerView: React.FC<LessonPlayerViewProps> = ({
  lesson,
  onBack,
  onLessonCompleted,
}) => {
  const [activeTab, setActiveTab] = useState<'theory' | 'quiz'>('theory');
  const [submissions, setSubmissions] = useState<Record<string, QuestionSubmission>>({});
  const [quizResult, setQuizResult] = useState<QuizEvaluationResult | null>(null);
  const [fillAnswers, setFillAnswers] = useState<Record<string, string>>({});
  const [reorderedTokens, setReorderedTokens] = useState<Record<string, string[]>>({});
  const [savedAlert, setSavedAlert] = useState(false);

  // Initialize reorder tokens if present
  React.useEffect(() => {
    const initTokens: Record<string, string[]> = {};
    lesson.exercises?.questions?.forEach(q => {
      if (q.type === 'reorder-sentence' && q.publicTokens?.length) {
        // Scramble words
        const words = [...q.publicTokens].sort(() => Math.random() - 0.5);
        initTokens[q.id] = words;
      }
    });
    setReorderedTokens(initTokens);
  }, [lesson]);

  const handleSelectOption = (questionId: string, optionId: string) => {
    setSubmissions(prev => ({
      ...prev,
      [questionId]: {
        questionId,
        selectedOptionId: optionId,
      },
    }));
  };

  const handleFillChange = (questionId: string, text: string) => {
    setFillAnswers(prev => ({ ...prev, [questionId]: text }));
    setSubmissions(prev => ({
      ...prev,
      [questionId]: {
        questionId,
        textAnswer: text,
      },
    }));
  };

  const handleMoveToken = (questionId: string, index: number, direction: 'left' | 'right') => {
    const tokens = [...(reorderedTokens[questionId] || [])];
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= tokens.length) return;

    const temp = tokens[index];
    tokens[index] = tokens[targetIdx];
    tokens[targetIdx] = temp;

    setReorderedTokens(prev => ({ ...prev, [questionId]: tokens }));
    setSubmissions(prev => ({
      ...prev,
      [questionId]: {
        questionId,
        arrangedTokens: tokens,
      },
    }));
  };

  const handleSubmitQuiz = async () => {
    try {
      const result = await submitQuiz(lesson.id, submissions);
      setQuizResult(result);
      if (result.isPassed) {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.7 } });
        StorageService.recordLessonCompletion(lesson.id, result.scorePercent);
        onLessonCompleted(lesson.id, result.scorePercent);
      }
    } catch (error: unknown) {
      setQuizResult(null);
      window.alert(error instanceof Error ? error.message : 'Quiz submission failed.');
    }
  };

  const handleSaveToNotebook = (title: string, translation: string, note?: string) => {
    StorageService.addToNotebook({
      entryType: 'grammar_note',
      title,
      translationBn: translation,
      notes: note || `Saved from lesson: ${lesson.titleEn}`,
      tags: [lesson.cefrLevel, 'LessonNote'],
    });
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 2500);
  };

  return (
    <div className="space-y-8 py-4 max-w-4xl mx-auto">
      {/* Top Bar Navigation */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 text-sm font-semibold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>লেসন তালিকায় ফিরুন</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-md">
            {lesson.cefrLevel}
          </span>
          <span className="text-xs text-slate-500 font-medium">
            ⏱️ {lesson.estimatedMinutes} মিনিট
          </span>
        </div>
      </div>

      {/* Lesson Header Title */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span>পাঠ্যক্রম অধ্যায় #{lesson.orderIndex}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-english">
          {lesson.titleEn}
        </h1>
        <h2 className="text-lg sm:text-xl font-bold text-emerald-700">
          {lesson.titleBn}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed pt-1">
          {lesson.descriptionBn}
        </p>

        {/* View Mode Tabs (Theory vs Quiz) */}
        <div className="pt-4 flex items-center gap-2 border-t border-slate-100">
          <button
            onClick={() => setActiveTab('theory')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              activeTab === 'theory'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            📖 মূল ব্যাখ্যা ও নিয়ম (Theory)
          </button>
          <button
            onClick={() => setActiveTab('quiz')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-1.5 ${
              activeTab === 'quiz'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            ✍️ কুইজ ও দক্ষতা যাচাই ({lesson.exercises?.questions?.length || 0} টি প্রশ্ন)
          </button>
        </div>
      </div>

      {savedAlert && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>নোটবুকে সফলভাবে সংরক্ষিত হয়েছে!</span>
        </div>
      )}

      {/* Mode 1: Theory & Grammar Rules */}
      {activeTab === 'theory' && (
        <div className="space-y-6">
          {/* Learning Objectives Card */}
          {lesson.learningObjectivesBn && lesson.learningObjectivesBn.length > 0 && (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>এই পাঠের শিখনফল (Learning Objectives):</span>
              </h3>
              <ul className="text-xs sm:text-sm text-emerald-950 space-y-1.5 pl-5 list-disc font-medium">
                {lesson.learningObjectivesBn.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Theory Markdown Content */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs prose prose-slate max-w-none text-slate-800 leading-relaxed font-bengali">
            <TheoryMarkdown content={lesson.theoryBanglaMarkdown} />
          </div>

          {/* Grammar Rules Section */}
          {lesson.grammarRules && lesson.grammarRules.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>ব্যাকরণগত মূল সূত্র ও সাধারণ ভুলসমূহ</span>
              </h3>

              {lesson.grammarRules.map((rule, idx) => (
                <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-base text-slate-900">{rule.ruleTitleBn}</h4>
                    <button
                      onClick={() => handleSaveToNotebook(rule.ruleTitleBn, rule.ruleExplanationBn, rule.formula)}
                      className="flex items-center gap-1 text-xs text-slate-500 hover:text-emerald-700 font-semibold transition"
                      title="নোটবুকে সংরক্ষণ করুন"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>নোটবুক</span>
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {rule.ruleExplanationBn}
                  </p>

                  {rule.formula && (
                    <div className="px-4 py-2.5 bg-slate-900 text-emerald-400 font-mono text-xs sm:text-sm font-semibold rounded-xl">
                      সূচক গঠন: {rule.formula}
                    </div>
                  )}

                  {/* Examples with Audio */}
                  <div className="space-y-2 pt-2">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">উদাহরণ:</div>
                    <div className="grid grid-cols-1 gap-2">
                      {rule.examples.map((ex, eIdx) => (
                        <div key={eIdx} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-slate-900 font-english flex items-center gap-2">
                              <span>{ex.en}</span>
                            </div>
                            <div className="text-xs text-slate-600 mt-0.5">{ex.bn}</div>
                          </div>
                          <button
                            onClick={() => speakEnglish(ex.en)}
                            className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 transition"
                            title="উচ্চারণ শুনুন"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Common Mistakes */}
                  {rule.commonMistakes && rule.commonMistakes.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs font-bold text-rose-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>বাংলাদেশী শিক্ষার্থীদের সাধারণ ভুল বনাম সঠিক রূপ:</span>
                      </div>
                      <div className="space-y-2">
                        {rule.commonMistakes.map((m, mIdx) => (
                          <div key={mIdx} className="p-3 bg-rose-50/50 border border-rose-200 rounded-xl space-y-1">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold text-rose-800 line-through">ভুল: {m.wrong}</span>
                              <span className="font-bold text-emerald-700">সঠিক: {m.right}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-normal">{m.explanationBn}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Jump to Quiz CTA */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 rounded-2xl flex items-center justify-between shadow-lg">
            <div>
              <h4 className="font-bold text-base">ব্যাখ্যা পড়া শেষ হয়েছে?</h4>
              <p className="text-xs text-emerald-100 mt-0.5">এখন ছোট একটি কুইজের মাধ্যমে আপনার বোঝাপড়া পরীক্ষা করে নিন।</p>
            </div>
            <button
              onClick={() => setActiveTab('quiz')}
              className="px-5 py-2.5 bg-white text-emerald-900 font-bold text-xs sm:text-sm rounded-xl shadow-md hover:bg-emerald-50 transition whitespace-nowrap"
            >
              কুইজে যান →
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Quiz & Interactive Assessment */}
      {activeTab === 'quiz' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-2">
            <h3 className="text-base font-bold text-slate-900">
              {lesson.exercises?.title || 'অনুশীলন ও কুইজ'}
            </h3>
            <p className="text-xs text-slate-600">
              {lesson.exercises?.instructionBn || 'প্রতিটি প্রশ্ন মনোযোগ দিয়ে পড়ে সঠিক উত্তর নির্বাচন বা লিখুন।'}
            </p>
          </div>

          {/* Quiz Evaluation Result Banner if submitted */}
          {quizResult && (
            <div
              className={`p-6 rounded-2xl border transition-all ${
                quizResult.isPassed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {quizResult.isPassed ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    ) : (
                      <HelpCircle className="w-6 h-6 text-amber-600" />
                    )}
                    <h4 className="text-lg font-extrabold">
                      {quizResult.isPassed ? 'অভিনন্দন! আপনি সফলভাবে পাশ করেছেন!' : 'আরেকটু প্র্যাকটিস প্রয়োজন'}
                    </h4>
                  </div>
                  <p className="text-xs sm:text-sm opacity-90">
                    স্কোর: {quizResult.scorePercent}% ({quizResult.correctCount}/{quizResult.totalQuestions} টি সঠিক উত্তর, {quizResult.earnedPoints}/{quizResult.totalPoints} পয়েন্ট)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setQuizResult(null);
                      setSubmissions({});
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-white text-slate-800 text-xs font-bold rounded-xl border border-slate-300 hover:bg-slate-50 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>পুনরায় চেষ্টা</span>
                  </button>
                  {quizResult.isPassed && (
                    <button
                      onClick={onBack}
                      className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-500 shadow-md transition"
                    >
                      পরবর্তী পাঠে যান →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Questions List */}
          <div className="space-y-6">
            {lesson.exercises?.questions?.map((q: QuizQuestion, qIndex: number) => {
              const res = quizResult?.questionResults.find(r => r.questionId === q.id);
              const isAnswered = submissions[q.id] !== undefined;

              return (
                <div
                  key={q.id}
                  className={`bg-white rounded-2xl border p-6 space-y-4 shadow-xs transition-all ${
                    res
                      ? res.isCorrect
                        ? 'border-emerald-300 bg-emerald-50/20'
                        : 'border-rose-300 bg-rose-50/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs font-bold rounded">
                      প্রশ্ন #{qIndex + 1} ({q.points} পয়েন্ট)
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 capitalize">
                      {q.type.replace('-', ' ')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-base font-bold text-slate-900 font-english flex items-center justify-between">
                      <span>{q.questionPromptEn}</span>
                      <button
                        onClick={() => speakEnglish(q.questionPromptEn)}
                        className="text-slate-400 hover:text-emerald-600 p-1"
                        title="প্রশ্নটি শুনুন"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-emerald-800 font-medium">
                      {q.questionPromptBn}
                    </div>
                  </div>

                  {/* Question Type: Multiple Choice */}
                  {(q.type === 'multiple-choice' || q.type === 'listening-select') && q.options && (
                    <div className="space-y-2 pt-1">
                      {q.options.map(opt => {
                        const isSelected = submissions[q.id]?.selectedOptionId === opt.id;
                        return (
                          <div
                            key={opt.id}
                            onClick={() => !quizResult && handleSelectOption(q.id, opt.id)}
                            className={`p-3.5 rounded-xl border text-sm font-semibold cursor-pointer transition flex items-center justify-between ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="font-english">{opt.textEn}</span>
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                              isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'
                            }`}>
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Question Type: Fill in the Blank */}
                  {q.type === 'fill-in-the-blank' && (
                    <div className="pt-1">
                      <input
                        type="text"
                        disabled={quizResult !== null}
                        value={fillAnswers[q.id] || ''}
                        onChange={e => handleFillChange(q.id, e.target.value)}
                        placeholder="সঠিক শব্দটি এখানে টাইপ করুন..."
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-english focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                    </div>
                  )}

                  {/* Question Type: Reorder Sentence */}
                  {q.type === 'reorder-sentence' && (
                    <div className="space-y-2 pt-1">
                      <div className="text-xs text-slate-500 font-medium">
                        শব্দগুলোর ডান/বাম তীরে ক্লিক করে সাজান:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(reorderedTokens[q.id] || []).map((token, tIdx) => (
                          <div
                            key={tIdx}
                            className="flex items-center gap-1 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-sm font-bold font-english"
                          >
                            <span>{token}</span>
                            {!quizResult && (
                              <div className="flex items-center gap-0.5 ml-1">
                                <button
                                  type="button"
                                  onClick={() => handleMoveToken(q.id, tIdx, 'left')}
                                  disabled={tIdx === 0}
                                  className="text-xs px-1 hover:bg-slate-200 rounded disabled:opacity-30"
                                >
                                  ◀
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveToken(q.id, tIdx, 'right')}
                                  disabled={tIdx === (reorderedTokens[q.id] || []).length - 1}
                                  className="text-xs px-1 hover:bg-slate-200 rounded disabled:opacity-30"
                                >
                                  ▶
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Feedback Explanation after evaluation */}
                  {res && (
                    <div
                      className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1 ${
                        res.isCorrect
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5">
                        {res.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>সঠিক হয়েছে! (+{res.earnedPoints} পয়েন্ট)</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-rose-600" />
                            <span>সঠিক উত্তর: "{res.correctAnswerText}"</span>
                          </>
                        )}
                      </div>
                      <p>{res.feedbackBn}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Submit Quiz Button */}
          {!quizResult && (
            <div className="flex items-center justify-end pt-4">
              <button
                onClick={handleSubmitQuiz}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl shadow-lg transition"
              >
                উত্তর জমা দিন (Submit Quiz)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
