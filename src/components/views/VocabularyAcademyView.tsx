import React, { useState } from 'react';
import {
  Search,
  Volume2,
  Bookmark,
  Sparkles,
  Award,
  Layers,
  BookOpen,
  Filter,
  Check,
  AlertCircle,
} from 'lucide-react';
import { VocabularyEntry, CefrLevel } from '../../types';
import { StorageService } from '../../lib/storage';
import { speakEnglish } from '../../lib/audio';

interface VocabularyViewProps {
  vocabularyList: VocabularyEntry[];
  onVocabUpdated?: () => void;
}

export const VocabularyAcademyView: React.FC<VocabularyViewProps> = ({
  vocabularyList,
  onVocabUpdated,
}) => {
  const [search, setSearch] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [onlyIelts, setOnlyIelts] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 2500);
  };

  const handleSaveToNotebook = (entry: VocabularyEntry) => {
    StorageService.addToNotebook({
      entryType: 'vocabulary',
      title: entry.word,
      translationBn: entry.primaryMeaningBn,
      notes: `${entry.partOfSpeech} - ${entry.senses[0]?.exampleEn || ''}`,
      tags: [entry.cefrLevel, ...(entry.ieltsRelevant ? ['IELTS'] : [])],
    });
    showNotification(`"${entry.word}" নোটবুকে সংরক্ষিত হয়েছে!`);
    onVocabUpdated?.();
  };

  const handleAddToSrs = (entry: VocabularyEntry) => {
    StorageService.createOrUpdateSrsCard({
      itemType: 'vocabulary',
      itemId: entry.id,
      titleEn: entry.word,
      titleBn: entry.primaryMeaningBn,
      subtext: `${entry.partOfSpeech} - ${entry.senses[0]?.exampleEn || ''}`,
    });
    showNotification(`"${entry.word}" স্মৃতি রিভিশন (SRS) কিউতে যোগ করা হয়েছে!`);
    onVocabUpdated?.();
  };

  const filtered = vocabularyList.filter(v => {
    const matchesSearch =
      search === '' ||
      v.word.toLowerCase().includes(search.toLowerCase()) ||
      v.primaryMeaningBn.includes(search);
    const matchesLevel = selectedLevel === 'all' || v.cefrLevel === selectedLevel;
    const matchesIelts = !onlyIelts || v.ieltsRelevant;
    return matchesSearch && matchesLevel && matchesIelts;
  });

  const levels: (CefrLevel | 'all')[] = ['all', 'Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'];

  return (
    <div className="space-y-8 py-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            শব্দভাণ্ডার একাডেমি
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Vocabulary Academy
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ৫টি ভার্ব ফর্ম, উচ্চারণ, বহুবিধ অর্থ, কলকেশন ও আইইএলটিএস উপযোগিতাসহ সম্পূর্ণ শব্দকোষ।
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="ইংরেজি শব্দ বা বাংলা অর্থ খুঁজুন..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>লেভেল:</span>
          </span>
          {levels.map(lvl => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                selectedLevel === lvl
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {lvl === 'all' ? 'সব লেভেল' : lvl}
            </button>
          ))}
        </div>

        <button
          onClick={() => setOnlyIelts(!onlyIelts)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
            onlyIelts
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>IELTS Focus Only</span>
        </button>
      </div>

      {/* Vocabulary Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map(entry => (
          <div
            key={entry.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 hover:border-slate-300 hover:shadow-md transition flex flex-col justify-between"
          >
            <div className="space-y-3">
              {/* Word Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-black text-slate-900 font-english tracking-tight">
                      {entry.word}
                    </h3>
                    <button
                      onClick={() => speakEnglish(entry.word)}
                      className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                      title="অডিও উচ্চারণ শুনুন"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500 font-mono mt-0.5">
                    <span>{entry.pronunciationIpa}</span>
                    <span>•</span>
                    <span className="capitalize text-slate-700 font-semibold">{entry.partOfSpeech}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-800 text-[11px] font-bold rounded">
                    {entry.cefrLevel}
                  </span>
                  {entry.ieltsRelevant && (
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-[11px] font-bold rounded flex items-center gap-1">
                      <Award className="w-3 h-3" />
                      <span>IELTS</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Primary Bengali Meaning */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                  মূল বাংলা অর্থ:
                </div>
                <div className="text-base font-extrabold text-emerald-950 mt-0.5">
                  {entry.primaryMeaningBn}
                </div>
              </div>

              {/* 5 Verb Forms Table (if verb) */}
              {entry.verbForms && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    ৫টি ভার্ব ফর্ম (Verb Forms):
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                    <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">V1 (Base)</div>
                      <div className="font-bold text-slate-900 font-english mt-0.5">{entry.verbForms.v1Base}</div>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">V2 (Past)</div>
                      <div className="font-bold text-slate-900 font-english mt-0.5">{entry.verbForms.v2PastSimple}</div>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">V3 (Past Part.)</div>
                      <div className="font-bold text-slate-900 font-english mt-0.5">{entry.verbForms.v3PastParticiple}</div>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">V4 (s/es)</div>
                      <div className="font-bold text-slate-900 font-english mt-0.5">{entry.verbForms.v4ThirdPerson}</div>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">V5 (-ing)</div>
                      <div className="font-bold text-slate-900 font-english mt-0.5">{entry.verbForms.v5PresentParticiple}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Word Family */}
              {entry.wordFamily && (
                <div className="pt-1">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Word Family (শব্দ পরিবার):
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {entry.wordFamily.noun && (
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                        Noun: <strong className="font-english">{entry.wordFamily.noun}</strong>
                      </span>
                    )}
                    {entry.wordFamily.verb && (
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                        Verb: <strong className="font-english">{entry.wordFamily.verb}</strong>
                      </span>
                    )}
                    {entry.wordFamily.adjective && (
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                        Adj: <strong className="font-english">{entry.wordFamily.adjective}</strong>
                      </span>
                    )}
                    {entry.wordFamily.adverb && (
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                        Adv: <strong className="font-english">{entry.wordFamily.adverb}</strong>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Senses & Contextual Examples */}
              {entry.senses && entry.senses[0] && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    প্রয়োগ ও বাক্য উদাহরণ:
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 font-english">
                      <span>"{entry.senses[0].exampleEn}"</span>
                      <button
                        onClick={() => speakEnglish(entry.senses[0].exampleEn)}
                        className="text-slate-400 hover:text-emerald-700 ml-2"
                        title="বাক্যটি শুনুন"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-slate-600">
                      {entry.senses[0].exampleBn}
                    </div>

                    {entry.senses[0].collocations && (
                      <div className="pt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500">Collocations:</span>
                        {entry.senses[0].collocations.map((c, cIdx) => (
                          <span key={cIdx} className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-english font-medium text-slate-700">
                            {c}
                          </span>
                        ))}
                      </div>
                    )}

                    {entry.senses[0].commonMistakesBn && (
                      <div className="text-[11px] text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-100 mt-1">
                        ⚠️ <strong>সতর্কতা:</strong> {entry.senses[0].commonMistakesBn}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Card Actions */}
            <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => handleAddToSrs(entry)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>রিভিশনে রাখুন (SRS)</span>
              </button>

              <button
                onClick={() => handleSaveToNotebook(entry)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>নোটবুকে সেভ</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-700">কোনো ভোকাবুলারি পাওয়া যায়নি</h3>
          <p className="text-xs text-slate-500 mt-1">অন্য কোনো ফিল্টার বা অনুসন্ধান শব্দ ব্যবহার করুন।</p>
        </div>
      )}
    </div>
  );
};
