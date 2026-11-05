import React, { useState } from 'react';
import {
  BookOpen,
  Volume2,
  Bookmark,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  Search,
  Filter,
  Check,
} from 'lucide-react';
import { GRAMMAR_TOPICS, GrammarTopic } from '../../data/grammarSeed';
import { StorageService } from '../../lib/storage';
import { speakEnglish } from '../../lib/audio';

export const GrammarAcademyView: React.FC = () => {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(GRAMMAR_TOPICS[0].id);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [savedAlert, setSavedAlert] = useState(false);

  const activeTopic = GRAMMAR_TOPICS.find(t => t.id === selectedTopicId) || GRAMMAR_TOPICS[0];

  const categories = ['all', 'Foundations', 'Sentence Structure', 'Tenses', 'Clauses'];

  const filteredTopics = GRAMMAR_TOPICS.filter(t => {
    const matchesCat = selectedCategory === 'all' || t.category === selectedCategory;
    const matchesSearch =
      search === '' ||
      t.titleEn.toLowerCase().includes(search.toLowerCase()) ||
      t.titleBn.includes(search);
    return matchesCat && matchesSearch;
  });

  const handleSaveToNotebook = () => {
    StorageService.addToNotebook({
      entryType: 'grammar_note',
      title: activeTopic.titleEn,
      translationBn: activeTopic.titleBn,
      notes: activeTopic.formula || activeTopic.summaryBn,
      tags: [activeTopic.cefrLevel, 'Grammar', activeTopic.category],
    });
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 2500);
  };

  return (
    <div className="space-y-8 py-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>প্রগ্রেসিভ ব্যাকরণ একাডেমি</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Grammar Academy
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Parts of Speech থেকে শুরু করে Conditionals ও Passive Voice—ধারাবাহিক ২২টি ব্যাকরণ পাঠশালা।
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ব্যাকরণ টপিক খুঁজুন..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      {savedAlert && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>নোটবুকে সফলভাবে সংরক্ষিত হয়েছে!</span>
        </div>
      )}

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
              selectedCategory === cat
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat === 'all' ? 'সব ক্যাটাগরি' : cat}
          </button>
        ))}
      </div>

      {/* Main Layout: Topic List on Left, Active Topic Reader on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Sidebar: Topic Selector List */}
        <div className="lg:col-span-1 space-y-2 max-h-[700px] overflow-y-auto pr-1">
          {filteredTopics.map(topic => {
            const isSelected = topic.id === selectedTopicId;
            return (
              <div
                key={topic.id}
                onClick={() => {
                  setSelectedTopicId(topic.id);
                  setQuizAnswer(null);
                }}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-emerald-50/70 border-emerald-400 shadow-sm ring-1 ring-emerald-400'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded">
                    {topic.cefrLevel}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold">{topic.category}</span>
                </div>
                <h4 className="font-bold text-sm text-slate-900 mt-1 font-english">
                  {topic.titleEn}
                </h4>
                <div className="text-xs font-semibold text-emerald-800 mt-0.5">
                  {topic.titleBn}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Content: Active Grammar Topic Reader */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
            {/* Topic Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded">
                    {activeTopic.cefrLevel}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">{activeTopic.category}</span>
                </div>
                <h2 className="text-2xl font-black text-slate-900 font-english mt-2">
                  {activeTopic.titleEn}
                </h2>
                <h3 className="text-lg font-bold text-emerald-700 mt-0.5">
                  {activeTopic.titleBn}
                </h3>
              </div>

              <button
                onClick={handleSaveToNotebook}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition shrink-0"
                title="নোটবুকে সংরক্ষণ করুন"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>নোটবুক</span>
              </button>
            </div>

            {/* Explanation */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                ১. বিস্তারিত বাংলা ব্যাখ্যা ও প্রয়োগ:
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed font-bengali">
                {activeTopic.explanationBn}
              </p>
            </div>

            {/* Formula Box if present */}
            {activeTopic.formula && (
              <div className="p-4 bg-slate-900 text-emerald-400 rounded-2xl font-mono text-xs sm:text-sm font-semibold space-y-1">
                <div className="text-[10px] text-slate-400 uppercase font-sans font-bold">গঠন প্রণালী (Formula):</div>
                <div>{activeTopic.formula}</div>
              </div>
            )}

            {/* Sentence Examples with Audio */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                ২. প্রমিত বাক্য উদাহরণ:
              </h4>
              <div className="space-y-2">
                {activeTopic.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 font-english">
                        {ex.en}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{ex.bn}</div>
                    </div>
                    <button
                      onClick={() => speakEnglish(ex.en)}
                      className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 transition"
                      title="শুনুন"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Common Mistakes */}
            {activeTopic.commonMistakes && activeTopic.commonMistakes.length > 0 && (
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>বাংলাদেশী শিক্ষার্থীদের সাধারণ ভুল বনাম সঠিক রূপ:</span>
                </h4>
                <div className="space-y-2">
                  {activeTopic.commonMistakes.map((m, mIdx) => (
                    <div key={mIdx} className="p-3.5 bg-rose-50/60 border border-rose-200 rounded-xl space-y-1">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-bold text-rose-800 line-through">ভুল: {m.wrong}</span>
                        <span className="font-bold text-emerald-700">সঠিক: {m.right}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{m.explanationBn}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Mastery Quiz */}
            <div className="p-5 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-3 pt-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>কুইক মাস্টারি চেক (Quick Check):</span>
              </div>
              <div className="text-sm font-bold text-slate-900 font-english">
                {activeTopic.quickQuiz.questionEn}
              </div>
              <div className="text-xs text-emerald-800 font-medium">
                {activeTopic.quickQuiz.questionBn}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {activeTopic.quickQuiz.options.map((opt, optIdx) => {
                  const isSelected = quizAnswer === optIdx;
                  const isCorrect = optIdx === activeTopic.quickQuiz.correctIndex;

                  return (
                    <button
                      key={optIdx}
                      onClick={() => setQuizAnswer(optIdx)}
                      className={`p-3 rounded-xl border text-xs font-bold text-left transition flex items-center justify-between ${
                        quizAnswer !== null
                          ? isCorrect
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : isSelected
                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                            : 'bg-white text-slate-600 border-slate-200 opacity-60'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-english">{opt}</span>
                      {quizAnswer !== null && isCorrect && <CheckCircle2 className="w-4 h-4 text-white" />}
                      {quizAnswer !== null && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-600" />}
                    </button>
                  );
                })}
              </div>

              {quizAnswer !== null && (
                <div className="text-xs text-emerald-900 font-medium pt-2 border-t border-emerald-200/60">
                  💡 <strong>ব্যাখ্যা:</strong> {activeTopic.quickQuiz.explanationBn}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
