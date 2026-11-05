import React, { useState } from 'react';
import {
  Cpu,
  Volume2,
  Bookmark,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Check,
  RefreshCw,
} from 'lucide-react';
import { analyzeSentence, SentenceAnalysisResult } from '../../lib/sentenceLab';
import { StorageService } from '../../lib/storage';
import { speakEnglish } from '../../lib/audio';

export const SentenceLabView: React.FC = () => {
  const [inputText, setInputText] = useState('I am learning English daily to achieve fluency.');
  const [analysis, setAnalysis] = useState<SentenceAnalysisResult>(() => analyzeSentence('I am learning English daily to achieve fluency.'));
  const [savedAlert, setSavedAlert] = useState(false);

  const presets = [
    'I am a student from Bangladesh.',
    'She speaks English with great confidence.',
    'They have achieved their target IELTS band score.',
    'Regular practice is essential for building real fluency.',
  ];

  const handleAnalyze = (textToAnalyze?: string) => {
    const text = textToAnalyze || inputText;
    if (!text.trim()) return;
    const res = analyzeSentence(text);
    setAnalysis(res);
  };

  const handleSaveToNotebook = () => {
    StorageService.addToNotebook({
      entryType: 'sentence',
      title: analysis.originalSentence,
      translationBn: analysis.naturalBanglaTranslation,
      notes: `Tense: ${analysis.tenseAndAspect} | Subject: ${analysis.syntacticBreakdown.subject}`,
      tags: ['SentenceLab', 'Grammar'],
    });
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 2500);
  };

  return (
    <div className="space-y-8 py-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 flex items-center gap-1.5">
          <Cpu className="w-4 h-4 text-teal-600" />
          <span>বাক্য বিশ্লেষণাগার ও ব্যাকরণ ল্যাব</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          Sentence Lab
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          যে কোনো ইংরেজি বাক্য লিখুন—সরাসরি বাক্যের উপাদান (Subject, Verb, Object), টেন্সের ধরণ এবং হাঁ-না-প্রশ্নবোধক রূপান্তর দেখুন।
        </p>
      </div>

      {savedAlert && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>বাক্যটি আপনার ব্যক্তিগত নোটবুকে সংরক্ষিত হয়েছে!</span>
        </div>
      )}

      {/* Input Box & Presets */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
          ইংরেজি বাক্য ইনপুট করুন:
        </label>
        
        <div className="flex flex-col sm:flex-row items-stretch gap-3">
          <input
            type="text"
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAnalyze()}
            placeholder="Type any English sentence here..."
            className="flex-1 px-4 py-3 border border-slate-300 rounded-xl text-base font-english focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          />
          <button
            onClick={() => handleAnalyze()}
            className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>বিশ্লেষণ করুন</span>
          </button>
        </div>

        {/* Quick Presets */}
        <div className="pt-2">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            দ্রুত নমুনা বাক্য পরীক্ষা করুন:
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setInputText(preset);
                  handleAnalyze(preset);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium font-english transition"
              >
                "{preset}"
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Analysis Output Section */}
      {analysis && (
        <div className="space-y-6">
          {/* Main Sentence Result Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-6 sm:p-8 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-bold rounded-md">
                বিশ্লেষিত বাক্য
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => speakEnglish(analysis.originalSentence)}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
                  title="উচ্চারণ শুনুন"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  onClick={handleSaveToNotebook}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-teal-300 transition"
                  title="নোটবুকে সেভ করুন"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold font-english text-white">
              "{analysis.originalSentence}"
            </h2>

            <div className="pt-2 border-t border-slate-800 text-teal-100 text-sm font-medium">
              💡 <strong>প্রাকৃতিক বাংলা ভাবার্থ:</strong> {analysis.naturalBanglaTranslation}
            </div>
          </div>

          {/* Syntactic Structure Decomposition Cards */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              ১. ব্যাকরণগত কাঠামোর ব্যবচ্ছেদ (Subject, Verb & Object):
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  Subject (কর্তা)
                </div>
                <div className="text-base font-black text-slate-900 font-english mt-1">
                  {analysis.syntacticBreakdown.subject}
                </div>
                <div className="text-xs text-slate-500 mt-1">বাক্যের মূল চালক বা বক্তা</div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Verb Phrase (ক্রিয়া)
                </div>
                <div className="text-base font-black text-slate-900 font-english mt-1">
                  {analysis.syntacticBreakdown.verbPhrase}
                </div>
                <div className="text-xs text-slate-500 mt-1">মূল কর্ম বা সংঘটন</div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                  Object / Complement (কর্ম)
                </div>
                <div className="text-base font-black text-slate-900 font-english mt-1 truncate">
                  {analysis.syntacticBreakdown.objectOrComplement || 'N/A'}
                </div>
                <div className="text-xs text-slate-500 mt-1">বাক্যের পরিপূরক অংশ</div>
              </div>
            </div>
          </div>

          {/* Tense & Aspect Details */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-2">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              ২. কাল ও ভাব (Tense & Aspect):
            </h3>
            <div className="text-base font-extrabold text-teal-800 font-english">
              {analysis.tenseAndAspect}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {analysis.tenseExplanationBn}
            </p>
          </div>

          {/* Interactive Word Tokens Breakdown */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              ৩. প্রতিটি শব্দের পদ ও ভূমিকা (Word-Level Token Tags):
            </h3>
            <div className="flex flex-wrap gap-2">
              {analysis.tokenTags.map((t, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center min-w-[70px]"
                >
                  <div className="text-sm font-bold text-slate-900 font-english">{t.token}</div>
                  <div className="text-[10px] font-semibold text-teal-700 uppercase mt-0.5">{t.partOfSpeech}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{t.meaningBn}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Sentence Form Conversions (Negative & Interrogative) */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              ৪. বাক্যের রূপান্তর (Sentence Transformations):
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-500">না-সূচক (Negative):</div>
                <div className="text-xs font-bold text-slate-900 font-english">{analysis.sentenceTransformations.negative}</div>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-500">প্রশ্নবোধক (Interrogative):</div>
                <div className="text-xs font-bold text-slate-900 font-english">{analysis.sentenceTransformations.interrogative}</div>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-500">না-প্রশ্নবোধক (Negative-Question):</div>
                <div className="text-xs font-bold text-slate-900 font-english">{analysis.sentenceTransformations.negativeInterrogative}</div>
              </div>
            </div>
          </div>

          {/* Bangladeshi Learner Alerts */}
          {analysis.bangladeshiLearnerAlertsBn && analysis.bangladeshiLearnerAlertsBn.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>বাংলাদেশী শিক্ষার্থীদের বিশেষ সতর্কতা (Common Traps):</span>
              </div>
              <ul className="text-xs sm:text-sm text-amber-950 space-y-1.5 pl-5 list-disc">
                {analysis.bangladeshiLearnerAlertsBn.map((alert, aIdx) => (
                  <li key={aIdx}>{alert}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
