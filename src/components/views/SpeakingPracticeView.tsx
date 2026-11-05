import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Clock,
  Award,
  BookOpen,
  Bookmark,
  Check,
  AlertCircle,
  HelpCircle,
  History,
  Trash2,
  ChevronRight,
  Sliders,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SpeakingPrompt, SpeakingRecord } from '../../types';
import { StorageService } from '../../lib/storage';
import {
  speakEnglish,
  isSpeechRecognitionSupported,
  startSpeechRecognition,
} from '../../lib/audio';

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  {
    id: 'spk-everyday-1',
    category: 'everyday',
    titleEn: 'Self-Introduction & Career Goals',
    titleBn: 'নিজের প্রাতিষ্ঠানিক পরিচয় ও ক্যারিয়ার লক্ষ্য প্রকাশ',
    situationEn: 'You are introducing yourself in an international English speaking club or university orientation in Dhaka.',
    situationBn: 'ঢাকা বা কোনো আন্তর্জাতিক ফোরামে নিজের পরিচয় দেওয়া এবং উচ্চশিক্ষা বা পেশাগত স্বপ্ন তুলে ধরা।',
    promptQuestionEn: 'Please introduce yourself, state your educational background, and explain why you want to become fluent in English.',
    promptQuestionBn: 'আপনার পরিচয় দিন, শিক্ষাগত যোগ্যতা উল্লেখ করুন এবং কেন ইংরেজি সাবলীলতা অর্জন আপনার লক্ষ্য তা ব্যাখ্যা করুন।',
    prepTimeSeconds: 30,
    speakingTimeSeconds: 60,
    usefulFrames: [
      'My name is [Name], and I am originally from [City/District]...',
      'I recently completed my studies in [Field] at [Institution]...',
      'One of my primary motivations for learning English is...',
      'Looking forward to the future, I aim to...',
    ],
    targetVocabulary: [
      { word: 'aspire', meaningBn: 'উচ্চাকাঙ্ক্ষা বা তীব্র ইচ্ছা পোষণ করা' },
      { word: 'proficient', meaningBn: 'দক্ষ বা পারদর্শী' },
      { word: 'cross-cultural', meaningBn: 'বিভিন্ন সংস্কৃতির মধ্যবর্তী' },
      { word: 'opportunity', meaningBn: 'সুযোগ বা সম্ভাবনা' },
    ],
    modelResponseEn: 'Hello everyone. My name is Shakil Ahmed, and I am originally from Chittagong, Bangladesh. I recently graduated with a degree in Computer Science from the University of Dhaka. One of my primary motivations for enhancing my English proficiency is to pursue a Master\'s degree abroad and collaborate effectively in global technical teams. Mastering fluent communication will empower me to present complex ideas with clarity and confidence.',
    pronunciationTipsBn: 'শব্দগুলোর শেষ সাউন্ড (যেমন: /d/, /t/) স্পষ্টভাবে উচ্চারণ করুন। "University" ও "Opportunity" শব্দের স্ট্রেস সঠিক সিলেবলে দিন।',
  },
  {
    id: 'spk-roleplay-1',
    category: 'roleplay',
    titleEn: 'At the Doctor\'s Clinic (Symptoms & Advice)',
    titleBn: 'ডাক্তারের চেম্বারে শারীরিক সমস্যা ও পরামর্শ বিনিময়',
    situationEn: 'You are visiting an English-speaking clinic to describe your fever, headache, and dietary issues.',
    situationBn: 'চিকিৎসকের কাছে নিজের শারীরিক অসুস্থতার লক্ষণগুলো স্পষ্ট ইংরেজিতে বর্ণনা করা।',
    promptQuestionEn: 'Explain to the physician how long you have felt unwell, your specific symptoms, and ask for lifestyle recommendations.',
    promptQuestionBn: 'চিকিৎসককে জানান কতদিন ধরে অসুস্থ বোধ করছেন, কী কী লক্ষণ রয়েছে এবং কী ধরনের সতর্কতা নেওয়া উচিত।',
    prepTimeSeconds: 30,
    speakingTimeSeconds: 60,
    usefulFrames: [
      'Good morning, doctor. I haven\'t been feeling well since...',
      'My main symptoms include a persistent headache and...',
      'It gets particularly worse whenever I...',
      'Could you kindly advise if I need any specific tests?',
    ],
    targetVocabulary: [
      { word: 'symptoms', meaningBn: 'রোগের লক্ষণসমূহ' },
      { word: 'persistent', meaningBn: 'নাছোড়বান্দা বা ক্রমাগত' },
      { word: 'fatigue', meaningBn: 'চরম ক্লান্তি বা অবসাদ' },
      { word: 'prescribe', meaningBn: 'ওষুধের নির্দেশপত্র দেওয়া' },
    ],
    modelResponseEn: 'Good morning, doctor. I have been feeling quite unwell for the past three days. I am experiencing a persistent dry cough along with moderate fever and severe fatigue. The condition noticeably worsens in the evening. I took some paracetamol, but the fever persists. Could you please examine me and suggest what medication or blood tests might be necessary?',
    pronunciationTipsBn: 'P-sound (/p/) এবং F-sound (/f/) এর মধ্যে পার্থক্য রক্ষা করুন। "Fever" যেন "Piber" না শোনায়। উপরের দাঁত নিচের ঠোঁটে লাগিয়ে /f/ সাউন্ড করুন।',
  },
  {
    id: 'spk-ielts-p1-1',
    category: 'ielts_part1',
    titleEn: 'IELTS Part 1: Hometown & Architecture',
    titleBn: 'আইইএলটিএস পার্ট ১: নিজের শহর ও পারিপার্শ্বিকতা',
    situationEn: 'The examiner asks about where you were born and what changes have taken place there.',
    situationBn: 'আইইএলটিএস পরীক্ষক আপনার জন্মস্থান এবং সাম্প্রতিক পরিবর্তন সম্পর্কে প্রশ্ন করছেন।',
    promptQuestionEn: 'Let\'s talk about your hometown. Where were you born, and how has your hometown changed over the past ten years?',
    promptQuestionBn: 'আপনার নিজ জেলা বা শহর কোথায় এবং বিগত ১০ বছরে সেখানে কী কী প্রধান পরিবর্তন এসেছে?',
    prepTimeSeconds: 15,
    speakingTimeSeconds: 45,
    usefulFrames: [
      'I was born and brought up in [City], which is situated in...',
      'Over the past decade, it has witnessed dramatic modernization...',
      'In particular, infrastructural developments such as flyovers and...',
      'While it has become more convenient, the traffic has unfortunately...',
    ],
    targetVocabulary: [
      { word: 'bustling', meaningBn: 'ব্যস্ত ও কর্মমুখর' },
      { word: 'infrastructure', meaningBn: 'অবকাঠামো' },
      { word: 'transformation', meaningBn: 'আমূল পরিবর্তন' },
      { word: 'cosmopolitan', meaningBn: 'সার্বজনীন বা বহু সংস্কৃতির' },
    ],
    modelResponseEn: 'I was born and raised in Sylhet, an energetic city in northeastern Bangladesh known for its tea plantations. Over the past decade, my hometown has undergone a dramatic transformation. High-rise commercial complexes and improved highway networks have modernized the area. Although this urban development has spurred economic prosperity, it has also brought increased traffic congestion.',
    pronunciationTipsBn: 'সংক্ষিপ্ত উত্তর এড়িয়ে ২-৩টি পূর্ণাঙ্গ বাক্যে উত্তর দিন। "Transformation" শব্দটিতে /eɪ/ সাউন্ড স্পষ্টভাবে উচ্চারণ করুন।',
  },
  {
    id: 'spk-ielts-p2-1',
    category: 'ielts_part2',
    titleEn: 'IELTS Part 2: Describe a Memorable Journey',
    titleBn: 'আইইএলটিএস পার্ট ২: একটি স্মরণীয় ভ্রমণ (Cue Card)',
    situationEn: 'You are given 1 minute to plan notes before speaking continuously for 1 to 2 minutes.',
    situationBn: 'পরীক্ষক আপনাকে একটি কিউ-কার্ড দিয়েছেন। ১ মিনিট নোট লেখার পর ২ মিনিট একটানা কথা বলতে হবে।',
    promptQuestionEn: 'Describe a memorable journey you took in Bangladesh. You should say: where you went, who you traveled with, what you did there, and explain why it was so memorable.',
    promptQuestionBn: 'বাংলাদেশের স্মরণীয় একটি ভ্রমণ বর্ণনা করুন: কোথায় গিয়েছিলেন, কাদের সাথে গিয়েছিলেন, কী করেছিলেন এবং কেন এটি স্মরণীয়।',
    prepTimeSeconds: 60,
    speakingTimeSeconds: 120,
    usefulFrames: [
      'I would like to talk about an unforgettable journey I undertook to...',
      'I was accompanied by a group of close university friends...',
      'What made this trip truly exceptional was...',
      'Looking back, this experience left an indelible impression on me because...',
    ],
    targetVocabulary: [
      { word: 'picturesque', meaningBn: 'ছবির মতো মনোরম' },
      { word: 'breathtaking', meaningBn: 'চোখ জুড়ানো চমৎকার' },
      { word: 'hospitality', meaningBn: 'আতিথেয়তা' },
      { word: 'indelible', meaningBn: 'চিরস্থায়ী বা অমোচনীয়' },
    ],
    modelResponseEn: 'I would like to speak about a memorable trip I took to Sajek Valley in Rangamati, Bangladesh. Two years ago, during the winter vacation, I traveled there with three of my university friends. The journey winding through the verdant hills was breathtaking. We stayed in an eco-resort atop the mountain where clouds drifted right across our balcony. What made the journey unforgettable was witnessing the sunrise above a sea of clouds, coupled with the warm hospitality of the indigenous communities. It provided a much-needed respite from the bustle of Dhaka.',
    pronunciationTipsBn: '১ মিনিট সময়ে ৪টি বুলেট পয়েন্টের জন্য মূল কিওয়ার্ড লিখে নিন। ফ্লুয়েন্সিতে যেন বড় কোনো লং পজ (দীর্ঘ নিরবতা) না ঘটে।',
  },
  {
    id: 'spk-ielts-p3-1',
    category: 'ielts_part3',
    titleEn: 'IELTS Part 3: Technology & Human Interaction',
    titleBn: 'আইইএলটিএস পার্ট ৩: প্রযুক্তি ও মানুষের আন্তঃসম্পর্ক',
    situationEn: 'In-depth abstract discussion with the examiner regarding artificial intelligence and social communication.',
    situationBn: 'আইইএলটিএস ৩য় অংশ: সাধারণ জীবনের বাইরে গিয়ে সমাজ ও প্রযুক্তির গভীর প্রভাব নিয়ে বিশ্লেষণাত্মক আলোচনা।',
    promptQuestionEn: 'Do you believe that modern digital communication brings people closer together or causes social isolation?',
    promptQuestionBn: 'আপনি কি মনে করেন ডিজিটাল যোগাযোগ মানুষকে কাছাকাছি নিয়ে এসেছে নাকি সামাজিকভাবে বিচ্ছিন্ন করে তুলছে?',
    prepTimeSeconds: 15,
    speakingTimeSeconds: 90,
    usefulFrames: [
      'That is an intriguing question with compelling arguments on both sides...',
      'On the one hand, digital platforms bridge geographic distances by...',
      'Conversely, excessive screen reliance can diminish face-to-face empathy...',
      'Ultimately, I believe balance is paramount because...',
    ],
    targetVocabulary: [
      { word: 'paramount', meaningBn: 'সর্বোচ্চ গুরুত্বপূর্ণ' },
      { word: 'diminish', meaningBn: 'হ্রাস পাওয়া বা কমা' },
      { word: 'virtual', meaningBn: 'ভার্চুয়াল বা কম্পিউটারভিত্তিক' },
      { word: 'superficial', meaningBn: 'ভাসা-ভাসা বা অগভীর' },
    ],
    modelResponseEn: 'That is a thought-provoking issue with compelling dimensions on both sides. On the one hand, digital connectivity has revolutionized communication by obliterating geographic barriers, allowing families separated across continents to converse instantaneously. Conversely, many researchers observe that online interactions tend to be relatively superficial, potentially eroding genuine emotional depth and escalating feelings of loneliness. In my assessment, technology itself is neutral; the outcome hinges entirely on whether individuals prioritize authentic human connection over passive screen consumption.',
    pronunciationTipsBn: 'আইইএলটিএস পার্ট ৩-এ ব্যক্তিগত উদাহরণ কম দিয়ে সামাজিক ও সার্বিক দৃষ্টিভঙ্গি থেকে উত্তর উপস্থাপন করুন। স্পষ্ট লিঙ্কার ব্যবহার করুন।',
  },
];

export const SpeakingPracticeView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<SpeakingPrompt['category']>('everyday');
  const [activePromptId, setActivePromptId] = useState<string>(SPEAKING_PROMPTS[0].id);

  // Prep Timer & Speaking Timer State
  const [prepTimeRemaining, setPrepTimeRemaining] = useState<number>(0);
  const [isPrepTimerRunning, setIsPrepTimerRunning] = useState<boolean>(false);

  const [speakingDuration, setSpeakingDuration] = useState<number>(0);
  const [isSpeakingTimerRunning, setIsSpeakingTimerRunning] = useState<boolean>(false);

  // Speech Recognition Live Transcript
  const [isListening, setIsListening] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const recognitionControllerRef = useRef<{ stop: () => void; abort: () => void } | null>(null);

  // Model & Frames View
  const [showModel, setShowModel] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'practice' | 'history'>('practice');

  // Self Evaluation Ratings (1 to 5)
  const [ratings, setRatings] = useState({
    fluency: 4,
    pronunciation: 4,
    vocabulary: 4,
    grammar: 4,
  });
  const [userNotes, setUserNotes] = useState('');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // History State
  const [historyList, setHistoryList] = useState<SpeakingRecord[]>(() => StorageService.getSpeakingRecords());

  const activePrompt = SPEAKING_PROMPTS.find(p => p.id === activePromptId) || SPEAKING_PROMPTS[0];

  // Prep Timer Countdown
  useEffect(() => {
    let interval: any = null;
    if (isPrepTimerRunning && prepTimeRemaining > 0) {
      interval = setInterval(() => {
        setPrepTimeRemaining(t => t - 1);
      }, 1000);
    } else if (prepTimeRemaining === 0 && isPrepTimerRunning) {
      setIsPrepTimerRunning(false);
      speakEnglish('Preparation time complete. Please begin speaking now.');
    }
    return () => clearInterval(interval);
  }, [isPrepTimerRunning, prepTimeRemaining]);

  // Speaking Duration Timer
  useEffect(() => {
    let interval: any = null;
    if (isSpeakingTimerRunning) {
      interval = setInterval(() => {
        setSpeakingDuration(t => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isSpeakingTimerRunning]);

  const handleStartPrepTimer = () => {
    setPrepTimeRemaining(activePrompt.prepTimeSeconds);
    setIsPrepTimerRunning(true);
  };

  const handleResetPrepTimer = () => {
    setIsPrepTimerRunning(false);
    setPrepTimeRemaining(activePrompt.prepTimeSeconds);
  };

  // Toggle Live Speech Recognition
  const handleToggleRecognition = () => {
    if (isListening) {
      // Stop
      if (recognitionControllerRef.current) {
        recognitionControllerRef.current.stop();
        recognitionControllerRef.current = null;
      }
      setIsListening(false);
      setIsSpeakingTimerRunning(false);
    } else {
      // Start
      setTranscript('');
      setSpeakingDuration(0);

      if (!isSpeechRecognitionSupported()) {
        alert('আপনার ব্রাউজারে Web Speech Recognition সমর্থিত নয়। তবে আপনি টাইমার দিয়ে স্বাভাবিকভাবে প্র্যাকটিস করতে পারেন।');
        return;
      }

      setIsSpeakingTimerRunning(true);
      const controller = startSpeechRecognition({
        onTranscript: (liveText, isFinal) => {
          setTranscript(liveText);
        },
        onError: err => {
          console.warn('Speech Rec error:', err);
          setIsListening(false);
          setIsSpeakingTimerRunning(false);
        },
        onEnd: () => {
          setIsListening(false);
          setIsSpeakingTimerRunning(false);
        },
      });

      if (controller) {
        recognitionControllerRef.current = controller;
        setIsListening(true);
      }
    }
  };

  const handleSaveAttempt = () => {
    const record: SpeakingRecord = {
      id: `spk-attempt-${Date.now()}`,
      userId: StorageService.getUser().id,
      promptId: activePrompt.id,
      promptTitle: activePrompt.titleEn,
      recordedAt: new Date().toISOString(),
      durationSeconds: speakingDuration || 45,
      transcript: transcript || 'Self-recorded practice session.',
      selfRating: ratings,
      notes: userNotes,
    };

    StorageService.saveSpeakingRecord(record);
    setHistoryList(StorageService.getSpeakingRecords());
    setSaveSuccessMsg('আপনার স্পিকিং অনুশীলন সফলভাবে সংরক্ষিত হয়েছে!');
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleDeleteHistory = (id: string) => {
    StorageService.deleteSpeakingRecord(id);
    setHistoryList(StorageService.getSpeakingRecords());
  };

  const filteredPrompts = SPEAKING_PROMPTS.filter(p => p.category === selectedCategory);

  return (
    <div className="space-y-8 py-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-md flex items-center gap-1">
              <Mic className="w-3.5 h-3.5" />
              <span>Speaking Studio</span>
            </span>
            <span className="text-xs text-slate-500 font-medium">Spoken Fluency & IELTS Interview</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            স্পিকিং প্র্যাকটিস স্টুডিও
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            দৈনন্দিন কথোপকথন, রোল-প্লে এবং আইইএলটিএস স্পিকিং পার্ট ১, ২ ও ৩ এর ইন্টারঅ্যাকটিভ ভয়েস অনুশীলন।
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start md:self-auto">
          <button
            onClick={() => setActiveTab('practice')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'practice' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>অনুশীলন (Practice)</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>হিস্ট্রি ({historyList.length})</span>
          </button>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-bounce">
          <Check className="w-4 h-4" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Main Practice Workspace */}
      {activeTab === 'practice' ? (
        <div className="space-y-6">
          {/* Category Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {[
              { id: 'everyday', label: '🗣️ দৈনন্দিন কথোপকথন' },
              { id: 'roleplay', label: '🎭 পরিস্থিতিভিত্তিক রোল-প্লে' },
              { id: 'ielts_part1', label: '🎯 IELTS Part 1: পরিচিতি' },
              { id: 'ielts_part2', label: '⏱️ IELTS Part 2: কিউ-কার্ড' },
              { id: 'ielts_part3', label: '🧠 IELTS Part 3: বিশ্লেষণ' },
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id as any);
                  const firstOfCat = SPEAKING_PROMPTS.find(p => p.category === cat.id);
                  if (firstOfCat) setActivePromptId(firstOfCat.id);
                  setShowModel(false);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Sub-prompt Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {filteredPrompts.map(p => (
              <button
                key={p.id}
                onClick={() => {
                  setActivePromptId(p.id);
                  setShowModel(false);
                  setPrepTimeRemaining(0);
                  setIsPrepTimerRunning(false);
                  setSpeakingDuration(0);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  activePromptId === p.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{p.titleEn}</span>
              </button>
            ))}
          </div>

          {/* Active Speaking Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
            {/* Top Prompt Question Area */}
            <div className="p-6 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 text-white rounded-2xl shadow-lg space-y-3">
              <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
                <span>সিচুয়েশন ও প্রশ্ন:</span>
                <button
                  onClick={() => speakEnglish(activePrompt.promptQuestionEn)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition text-[11px]"
                  title="প্রশ্ন শুনুন"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>প্রশ্ন শুনুন</span>
                </button>
              </div>

              <h2 className="text-lg sm:text-xl font-black font-english text-white">
                "{activePrompt.promptQuestionEn}"
              </h2>

              <div className="text-xs sm:text-sm text-emerald-100 font-medium pt-2 border-t border-emerald-900/60">
                💡 <strong>বাংলা ভাবার্থ:</strong> {activePrompt.promptQuestionBn}
              </div>
            </div>

            {/* Preparation Countdown Timer (crucial for IELTS & response planning) */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>নোট প্রস্তুতকরণ টাইমার (Prep Time: {activePrompt.prepTimeSeconds}s):</span>
                </div>
                <p className="text-xs text-amber-800">
                  কথা বলা শুরু করার আগে মূল পয়েন্টগুলো মাথায় সাজিয়ে নিন।
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="font-mono text-2xl font-black text-amber-900 bg-white px-4 py-1.5 rounded-xl border border-amber-300 shadow-xs">
                  {prepTimeRemaining > 0 ? `${prepTimeRemaining}s` : `${activePrompt.prepTimeSeconds}s`}
                </div>
                {!isPrepTimerRunning ? (
                  <button
                    onClick={handleStartPrepTimer}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl shadow-xs transition"
                  >
                    টাইমার শুরু
                  </button>
                ) : (
                  <button
                    onClick={handleResetPrepTimer}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition"
                  >
                    রিসেট
                  </button>
                )}
              </div>
            </div>

            {/* Live Voice Recording & Speech Recognition */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4 text-center">
              <div className="flex flex-col items-center justify-center space-y-3">
                <button
                  onClick={handleToggleRecognition}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-xl ${
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse ring-8 ring-rose-200'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white hover:scale-105'
                  }`}
                  title={isListening ? 'রেকর্ডিং বন্ধ করুন' : 'মাইক্রোফোনে কথা বলুন'}
                >
                  {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>

                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {isListening ? 'কথা বলুন... আপনার কণ্ঠ শনাক্ত হচ্ছে' : 'মাইক্রোফোনে চাপ দিয়ে কথা বলা শুরু করুন'}
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-500 mt-1">
                    কথা বলার সময়: {speakingDuration} সেকেন্ড (টার্গেট: {activePrompt.speakingTimeSeconds}s)
                  </div>
                </div>
              </div>

              {/* Real-time speech transcript output */}
              {transcript && (
                <div className="p-4 bg-white rounded-xl border border-slate-200 text-left font-english text-sm text-slate-800 shadow-xs">
                  <div className="text-[11px] font-bold text-emerald-700 font-sans uppercase mb-1">
                    আপনার স্বতঃস্ফূর্ত বক্তব্য (Spoken Transcript):
                  </div>
                  <p className="leading-relaxed font-medium">"{transcript}"</p>
                </div>
              )}
            </div>

            {/* Response Planning: Useful Sentence Frames */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>বক্তব্য শুরুর ফ্রেমওয়ার্ক (Useful Sentence Frames & Discourse Markers):</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activePrompt.usefulFrames.map((frame, fIdx) => (
                  <div
                    key={fIdx}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium font-english text-slate-800 flex items-center justify-between"
                  >
                    <span>{frame}</span>
                    <button
                      onClick={() => speakEnglish(frame)}
                      className="text-slate-400 hover:text-emerald-600 ml-2"
                      title="শুনুন"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Target Vocabulary Spotlight */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                উচ্চমানের টার্গেট ভোকাবুলারি (Band 7+ Vocabulary):
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activePrompt.targetVocabulary.map((v, vIdx) => (
                  <div key={vIdx} className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 text-center">
                    <div className="font-english font-bold text-xs text-emerald-950 flex items-center justify-center gap-1">
                      <span>{v.word}</span>
                      <button
                        onClick={() => speakEnglish(v.word)}
                        className="text-emerald-700 hover:text-emerald-900"
                        title="উচ্চারণ শুনুন"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{v.meaningBn}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pronunciation & Bengali Traps */}
            <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl text-xs text-teal-950 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-teal-900">
                <AlertCircle className="w-4 h-4 text-teal-600" />
                <span>উচ্চারণ ও বাংলাদেশি শিক্ষার্থীদের সাধারণ জড়তা নিরসন:</span>
              </div>
              <p className="leading-relaxed">{activePrompt.pronunciationTipsBn}</p>
            </div>

            {/* Benchmark Model Answer Toggle */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setShowModel(!showModel)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4 text-slate-500" />
                  <span>{showModel ? 'মডেল উত্তর লুকান' : 'প্রমিত আদর্শ উত্তর দেখুন (Band 8+ Native Response)'}</span>
                </button>

                {showModel && (
                  <button
                    onClick={() => speakEnglish(activePrompt.modelResponseEn)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>পুরো মডেল উত্তরটি শুনুন</span>
                  </button>
                )}
              </div>

              {showModel && (
                <div className="p-5 bg-slate-900 text-slate-200 rounded-2xl font-english text-xs sm:text-sm leading-relaxed space-y-2 animate-fadeIn">
                  <div className="text-emerald-400 font-sans font-bold text-xs uppercase tracking-wider">
                    Model Response:
                  </div>
                  <p className="text-slate-100">{activePrompt.modelResponseEn}</p>
                </div>
              )}
            </div>

            {/* Guided Self-Assessment Form */}
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                  আত্ম-মূল্যায়ন ও সেশন সংরক্ষণ (Self-Assessment & Save Record):
                </h4>
                <span className="text-[11px] text-slate-500">IELTS 4-Pillar Rubric</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { key: 'fluency', label: 'Fluency & Coherence', val: ratings.fluency },
                  { key: 'pronunciation', label: 'Pronunciation', val: ratings.pronunciation },
                  { key: 'vocabulary', label: 'Lexical Resource', val: ratings.vocabulary },
                  { key: 'grammar', label: 'Grammar Accuracy', val: ratings.grammar },
                ].map(r => (
                  <div key={r.key} className="bg-white p-3 rounded-xl border border-slate-200 text-center space-y-1">
                    <div className="text-[11px] font-bold text-slate-700">{r.label}</div>
                    <select
                      value={r.val}
                      onChange={e => setRatings(prev => ({ ...prev, [r.key]: Number(e.target.value) }))}
                      className="w-full text-xs font-bold border rounded-lg p-1 bg-white text-center"
                    >
                      <option value={5}>⭐⭐⭐⭐⭐ (5.0 Excellent)</option>
                      <option value={4}>⭐⭐⭐⭐ (4.0 Good)</option>
                      <option value={3}>⭐⭐⭐ (3.0 Fair)</option>
                      <option value={2}>⭐⭐ (2.0 Developing)</option>
                    </select>
                  </div>
                ))}
              </div>

              <textarea
                rows={2}
                value={userNotes}
                onChange={e => setUserNotes(e.target.value)}
                placeholder="ব্যক্তিগত নোট: কোথায় জড়তা হয়েছিল বা পরবর্তী সময়ে কী উন্নয়ন করবেন..."
                className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />

              <div className="flex justify-end">
                <button
                  onClick={handleSaveAttempt}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>অনুশীলন রেকর্ড সংরক্ষণ করুন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* History View */
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">স্পিকিং অনুশীলনের রেকর্ডসমূহ</h3>
              <p className="text-xs text-slate-500 mt-0.5">বিগত সময়ে করা ভয়েস ও প্র্যাকটিস সেশনের বিবরণ।</p>
            </div>
          </div>

          {historyList.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Mic className="w-10 h-10 mx-auto text-slate-300" />
              <div className="text-sm font-bold text-slate-600">এখনো কোনো স্পিকিং সেশন সংরক্ষিত নেই</div>
              <p className="text-xs text-slate-400">প্র্যাকটিস ট্যাবে গিয়ে নিজের ভয়েস রেকর্ড করুন এবং সেভ করুন।</p>
            </div>
          ) : (
            <div className="space-y-4">
              {historyList.map(item => (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3 hover:border-slate-300 transition"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 font-english">{item.promptTitle}</h4>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {new Date(item.recordedAt).toLocaleString()} • স্থায়িত্ব: {item.durationSeconds} সেকেন্ড
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteHistory(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="ডিলিট করুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.transcript && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs font-english text-slate-700">
                      "{item.transcript}"
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600 pt-1">
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                      Fluency: {item.selfRating.fluency}/5
                    </span>
                    <span className="px-2 py-0.5 bg-teal-100 text-teal-800 rounded">
                      Pronunciation: {item.selfRating.pronunciation}/5
                    </span>
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded">
                      Vocabulary: {item.selfRating.vocabulary}/5
                    </span>
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded">
                      Grammar: {item.selfRating.grammar}/5
                    </span>
                  </div>

                  {item.notes && (
                    <div className="text-xs text-slate-500 italic">
                      নোট: {item.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
