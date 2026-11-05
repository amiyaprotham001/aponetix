export interface GrammarTopic {
  id: string;
  category: string;
  titleEn: string;
  titleBn: string;
  cefrLevel: 'Pre-A1' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  summaryBn: string;
  formula?: string;
  explanationBn: string;
  examples: { en: string; bn: string; note?: string }[];
  commonMistakes: { wrong: string; right: string; explanationBn: string }[];
  quickQuiz: {
    questionEn: string;
    questionBn: string;
    options: string[];
    correctIndex: number;
    explanationBn: string;
  };
}

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'parts-of-speech',
    category: 'Foundations',
    titleEn: 'The 8 Parts of Speech',
    titleBn: 'পদের শ্রেণিবিভাগ (Parts of Speech)',
    cefrLevel: 'Pre-A1',
    summaryBn: 'বাক্যের প্রতিটি শব্দের সুনির্দিষ্ট পদ ও কাজ চেনার সহজ উপায়।',
    explanationBn: 'ইংরেজিতে প্রতিটি শব্দ তার ব্যবহারের ওপর ভিত্তি করে ৮টি ভাগে বিভক্ত: Noun (নাম), Pronoun (সর্বনাম), Verb (ক্রিয়া), Adjective (বিশেষণ), Adverb (ক্রিয়া বিশেষণ), Preposition (পদান্বয়ী অব্যয়), Conjunction (সংযোজক অব্যয়) এবং Interjection (আবেগসূচক অব্যয়)।',
    examples: [
      { en: 'Tanvir (Noun) reads (Verb) a good (Adjective) book (Noun) daily (Adverb).', bn: 'তানভীর প্রতিদিন একটি ভালো বই পড়ে।' },
    ],
    commonMistakes: [
      {
        wrong: 'He speaks very fastly.',
        right: 'He speaks very fast.',
        explanationBn: 'Fast নিজেই Adverb, ইংরেজিতে "fastly" বলে কোনো শব্দ নেই।',
      },
    ],
    quickQuiz: {
      questionEn: 'In the sentence "She runs quickly", what part of speech is "quickly"?',
      questionBn: '"She runs quickly" বাক্যে "quickly" কোন পদ?',
      options: ['Noun', 'Verb', 'Adverb', 'Adjective'],
      correctIndex: 2,
      explanationBn: '"Quickly" শব্দটি "runs" (ক্রিয়া) কীভাবে ঘটছে তা নির্দেশ করায় এটি Adverb।',
    },
  },
  {
    id: 'subject-verb-agreement',
    category: 'Sentence Structure',
    titleEn: 'Subject-Verb Agreement',
    titleBn: 'কর্তা ও ক্রিয়ার সামঞ্জস্য (Subject-Verb Agreement)',
    cefrLevel: 'A1',
    summaryBn: 'Subject একবচন হলে Verb একবচন এবং বহুবচন হলে Verb বহুবচন হওয়ার মূল নিয়ম।',
    formula: 'Singular Subject + Singular Verb (V + s/es) ; Plural Subject + Plural Verb',
    explanationBn: 'Third-person singular subject (He, She, It, বা যেকোনো একজন ব্যক্তির নাম যেমন Rahim) এর পরে Present Simple tenses এ মূল verb এর সাথে "s" বা "es" যুক্ত করতে হয়।',
    examples: [
      { en: 'He plays cricket every Friday.', bn: 'সে প্রতি শুক্রবার ক্রিকেট খেলে।' },
      { en: 'They play cricket every Friday.', bn: 'তারা প্রতি শুক্রবার ক্রিকেট খেলে।' },
    ],
    commonMistakes: [
      {
        wrong: 'He go to school / Everybody are here',
        right: 'He goes to school / Everybody is here',
        explanationBn: 'Everybody ব্যাকরণগতভাবে Singular হিসেবে গণ্য হয়, তাই Verb এর সাথে "is" বসবে।',
      },
    ],
    quickQuiz: {
      questionEn: 'Choose the correct form: "Neither of the boys ___ present."',
      questionBn: 'সঠিক রূপটি বাছাই করুন:',
      options: ['is', 'are', 'were', 'have been'],
      correctIndex: 0,
      explanationBn: '"Neither of..." এর পরে Plural noun বসলেও ব্যাকরণ অনুসারে Verb সর্বদা Singular ("is") হয়।',
    },
  },
  {
    id: 'tenses-aspect',
    category: 'Tenses',
    titleEn: 'All 12 Tenses & Aspect Breakdown',
    titleBn: '১২টি টেন্স ও সময়ের পরিপ্রেক্ষিত',
    cefrLevel: 'A2',
    summaryBn: 'Present, Past এবং Future এর Simple, Continuous, Perfect ও Perfect Continuous এর সুনির্দিষ্ট প্রয়োগ।',
    explanationBn: 'টেন্স শুধু সময় নয়, কাজের সমাপ্তি ও চলমানতার রূপও (Aspect) প্রকাশ করে। অভ্যাসগত কাজে Simple, চলমান কাজে Continuous, ফলাফল বিদ্যমান থাকলে Perfect এবং সময়ের দৈর্ঘ্য উল্লেখ থাকলে Perfect Continuous ব্যবহৃত হয়।',
    examples: [
      { en: 'I have lived in Dhaka for five years.', bn: 'আমি পাঁচ বছর ধরে ঢাকায় বাস করছি (Present Perfect)।' },
      { en: 'When I arrived, he had already left.', bn: 'আমি পৌঁছানোর আগেই সে চলে গিয়েছিল (Past Perfect)।' },
    ],
    commonMistakes: [
      {
        wrong: 'I have seen him yesterday.',
        right: 'I saw him yesterday.',
        explanationBn: 'Yesterday, ago, last year ইত্যাদি নির্দিষ্ট অতীত সময়ের উল্লেখ থাকলে Present Perfect না হয়ে Past Simple হয়।',
      },
    ],
    quickQuiz: {
      questionEn: 'Which sentence correctly uses the Past Simple tense?',
      questionBn: 'কোন বাক্যটিতে Past Simple এর সঠিক প্রয়োগ হয়েছে?',
      options: [
        'I have met him two days ago.',
        'I met him two days ago.',
        'I was meet him two days ago.',
      ],
      correctIndex: 1,
      explanationBn: '"Two days ago" নির্দিষ্ট অতীত সময় নির্দেশ করায় Past Simple (met) হবে।',
    },
  },
  {
    id: 'conditionals',
    category: 'Clauses',
    titleEn: 'Conditionals (Zero, 1st, 2nd, 3rd)',
    titleBn: 'শর্তসাপেক্ষ বাক্যসমূহ (Conditionals)',
    cefrLevel: 'B1',
    summaryBn: 'বাস্তব সম্ভাবনা থেকে শুরু করে কাল্পনিক ও অতীতের অনুশোচনা প্রকাশের নিয়ম।',
    formula: '1st: If + Present, Will + V1 | 2nd: If + Past, Would + V1 | 3rd: If + Past Perfect, Would have + V3',
    explanationBn: 'কন্ডিশনাল চার প্রকার: চিরন্তন সত্যে Zero Conditional; ভবিষ্যতে সম্ভাব্য ঘটনায় First Conditional; বর্তমানের অবাস্তব বা কাল্পনিক কল্পনায় Second Conditional; এবং অতীতের হাতছাড়া সুযোগে Third Conditional।',
    examples: [
      { en: 'If it rains, we will stay at home.', bn: 'বৃষ্টি হলে আমরা ঘরে থাকব (1st Conditional)।' },
      { en: 'If I were you, I would accept the scholarship.', bn: 'আমি যদি তোমার জায়গায় হতাম, স্কলারশিপটি নিতাম (2nd Conditional)।' },
      { en: 'If I had studied harder, I would have passed.', bn: 'আমি যদি আরও বেশি পড়তাম, তবে পাস করে যেতাম (3rd Conditional)।' },
    ],
    commonMistakes: [
      {
        wrong: 'If I will go, I will meet him.',
        right: 'If I go, I will meet him.',
        explanationBn: 'If-clause এর অংশে কখনো "will" বা "shall" বসে না, সেখানে Present Simple বসে।',
      },
    ],
    quickQuiz: {
      questionEn: '"If she had left earlier, she ___ the flight."',
      questionBn: 'সঠিক অপশনটি নির্বাচন করুন:',
      options: ['will catch', 'would catch', 'would have caught'],
      correctIndex: 2,
      explanationBn: 'Third conditional এ if + past perfect থাকলে মূল ক্লজে "would have + V3" (would have caught) বসে।',
    },
  },
  {
    id: 'passive-voice',
    category: 'Sentence Structure',
    titleEn: 'Passive Voice in Academic Writing',
    titleBn: 'কর্মবাচ্য ও ফর্মাল লেখায় প্যাসিভ ভয়েসের ভূমিকা',
    cefrLevel: 'B2',
    summaryBn: 'আইইএলটিএস ও অফিসিয়াল ডকুমেন্টে কর্তার চেয়ে কর্ম ও ফলাফলকে প্রাধান্য দেওয়ার নিয়ম।',
    formula: 'Object + Be Verb (কাল অনুযায়ী) + Past Participle (V3) + (by Subject)',
    explanationBn: 'যখন কে কাজটি করেছে তার চেয়ে কাজটি কী হয়েছে তা বেশি গুরুত্বপূর্ণ, তখন Passive Voice ব্যবহৃত হয়। যেমন বিজ্ঞানের গবেষণা বা সরকারি প্রতিবেদনে।',
    examples: [
      { en: 'The survey was conducted across all divisions of Bangladesh.', bn: 'বাংলাদেশের সকল বিভাগে জরিপটি পরিচালিত হয়েছিল।' },
    ],
    commonMistakes: [
      {
        wrong: 'The house was build in 1990.',
        right: 'The house was built in 1990.',
        explanationBn: 'Passive এ সর্বদা Verb এর Past Participle (V3: built) ব্যবহার করতে হয়।',
      },
    ],
    quickQuiz: {
      questionEn: 'Change to passive: "Scientists discovered a new species."',
      questionBn: 'প্যাসিভ রূপান্তর কোনটি?',
      options: [
        'A new species is discovered by scientists.',
        'A new species was discovered by scientists.',
        'A new species had discovered by scientists.',
      ],
      correctIndex: 1,
      explanationBn: 'Past simple এ Passive করতে "was/were + V3" (was discovered) বসে।',
    },
  },
];
