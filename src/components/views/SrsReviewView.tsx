import React, { useState } from 'react';
import {
  Sparkles,
  Volume2,
  CheckCircle2,
  RotateCcw,
  Layers,
  Award,
  Clock,
  Eye,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SrsCard } from '../../types';
import { StorageService } from '../../lib/storage';
import { speakEnglish } from '../../lib/audio';

interface SrsReviewViewProps {
  onCardReviewed?: () => void;
}

export const SrsReviewView: React.FC<SrsReviewViewProps> = ({ onCardReviewed }) => {
  const [cards, setCards] = useState<SrsCard[]>(() => StorageService.getDueSrsCards());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionCompletedCount, setSessionCompletedCount] = useState(0);

  const currentCard = cards[currentIndex];
  const allCards = StorageService.getSrsCards();

  const handleRateCard = (quality: number) => {
    if (!currentCard) return;

    StorageService.reviewSrsCard(currentCard.id, quality);
    setIsFlipped(false);
    setSessionCompletedCount(prev => prev + 1);

    if (currentIndex + 1 < cards.length) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // Finished all due cards!
      setCards([]);
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
      });
    }

    onCardReviewed?.();
  };

  return (
    <div className="space-y-8 py-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>স্মৃতি ও স্পেসড রিপিটিশন (SM-2 Algorithm)</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
          Spaced Review Queue
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          ভুলে যাওয়ার বৈজ্ঞানিক প্রবণতা রোধ করতে সঠিক সময়ে আপনার দুর্বল শব্দ ও বাক্যগুলো স্বয়ংক্রিয়ভাবে ফিরে আসবে।
        </p>
      </div>

      {/* Review Queue Statistics Banner */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <div className="text-2xl font-black text-amber-600">{cards.length}</div>
          <div className="text-xs text-slate-500 font-semibold mt-0.5">আজকের রিভিশন</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <div className="text-2xl font-black text-emerald-600">
            {allCards.filter(c => c.repetitionCount >= 3).length}
          </div>
          <div className="text-xs text-slate-500 font-semibold mt-0.5">আয়ত্তে থাকা শব্দ</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <div className="text-2xl font-black text-slate-700">{sessionCompletedCount}</div>
          <div className="text-xs text-slate-500 font-semibold mt-0.5">আজকে সম্পন্ন</div>
        </div>
      </div>

      {/* Active Flashcard */}
      {currentCard ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 sm:p-12 min-h-[380px] flex flex-col justify-between space-y-6 text-center">
          {/* Card Top Indicator */}
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span className="capitalize px-2 py-0.5 bg-slate-100 rounded-md text-slate-700 font-bold">
              {currentCard.itemType}
            </span>
            <span>কার্ড {currentIndex + 1} / {cards.length}</span>
          </div>

          {/* Front Side: Question / Prompt */}
          <div className="space-y-4 my-auto">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 font-english tracking-tight">
              {currentCard.titleEn}
            </h2>

            <button
              onClick={() => speakEnglish(currentCard.titleEn)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
            >
              <Volume2 className="w-4 h-4 text-emerald-600" />
              <span>উচ্চারণ শুনুন</span>
            </button>

            {/* Back Side: Revealed Answer */}
            {isFlipped ? (
              <div className="pt-6 mt-4 border-t border-slate-100 space-y-2 animate-fadeIn">
                <div className="text-xl sm:text-2xl font-black text-emerald-800">
                  {currentCard.titleBn}
                </div>
                <div className="text-xs sm:text-sm text-slate-600 font-medium max-w-md mx-auto">
                  {currentCard.subtext}
                </div>
                <div className="text-[11px] text-slate-400 font-mono pt-1">
                  পূর্ববর্তী ইন্টারভাল: {currentCard.intervalDays} দিন • Ease: {currentCard.easeFactor}
                </div>
              </div>
            ) : (
              <div className="pt-8">
                <button
                  onClick={() => setIsFlipped(true)}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center gap-2 mx-auto"
                >
                  <Eye className="w-4 h-4" />
                  <span>উত্তর দেখুন (Reveal Meaning)</span>
                </button>
              </div>
            )}
          </div>

          {/* Quality Rating Buttons (visible only after flipped) */}
          {isFlipped && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                আপনার মনে রাখতে কতটা সহজ লেগেছে?
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => handleRateCard(1)}
                  className="p-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs transition"
                >
                  <div>ভুলে গেছি</div>
                  <div className="text-[10px] text-rose-600 font-normal mt-0.5">কাল আবার (1d)</div>
                </button>

                <button
                  onClick={() => handleRateCard(3)}
                  className="p-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs transition"
                >
                  <div>কঠিন মনে হয়েছে</div>
                  <div className="text-[10px] text-amber-600 font-normal mt-0.5">শীঘ্রই (1d)</div>
                </button>

                <button
                  onClick={() => handleRateCard(4)}
                  className="p-3 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs transition"
                >
                  <div>মোটামুটি মনে আছে</div>
                  <div className="text-[10px] text-teal-600 font-normal mt-0.5">স্বাভাবিক ({Math.round(currentCard.intervalDays * currentCard.easeFactor)}d)</div>
                </button>

                <button
                  onClick={() => handleRateCard(5)}
                  className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs transition"
                >
                  <div>খুব সহজ!</div>
                  <div className="text-[10px] text-emerald-600 font-normal mt-0.5">দীর্ঘমেয়াদী ({Math.round(currentCard.intervalDays * (currentCard.easeFactor + 0.15))}d)</div>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Empty Queue Screen */
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl">
            🎉
          </div>
          <h3 className="text-xl font-bold text-slate-900">
            আজকের সমস্ত রিভিশন সম্পন্ন হয়েছে!
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            আপনার ফ্ল্যাশকার্ডগুলো স্মৃতিতে পাকাপোক্ত করার জন্য নতুন পাঠ সম্পন্ন করুন অথবা ভোকাবুলারি একাডেমি থেকে আরও শব্দ যোগ করুন।
          </p>

        </div>
      )}
    </div>
  );
};
