import { CourseTrack, LessonContent } from '../types';
import { computeFingerprint } from '../lib/dedup';

export const INITIAL_TRACKS: CourseTrack[] = [
  {
    id: 'track-a-foundations',
    code: 'TRACK-A',
    titleEn: 'English Foundations & Phonics',
    titleBn: 'ইংরেজি বর্ণমালা ও প্রাথমিক উচ্চারণ ভিত্তি',
    taglineBn: 'শূন্য থেকে শুরু করে সঠিক উচ্চারণ ও বেসিক ইংরেজি বাক্য গঠন শিখুন',
    cefrLevelRange: 'Pre-A1 to A1',
    descriptionBn: 'যাঁরা ইংরেজি পড়তে বা বুঝতে ভয় পান, তাঁদের জন্য একদম গোড়া থেকে ইংরেজি ধ্বনিতত্ত্ব, বর্ণমালা এবং অতি প্রয়োজনীয় প্রাত্যহিক বাক্য।',
    modules: [
      {
        id: 'mod-a1-alphabet',
        trackId: 'track-a-foundations',
        titleEn: 'Alphabet, Sounds & Phonics',
        titleBn: 'বর্ণমালা, ধ্বনি ও সঠিক উচ্চারণ',
        descriptionBn: 'ইংরেজি ২৬টি বর্ণের সঠিক উচ্চারণ, ভাওয়েল (Vowel) ও কনসোনেন্ট (Consonant) এর শব্দ তৈরি।',
        cefrLevel: 'Pre-A1',
        orderIndex: 1,
        lessonIds: ['lesson-a1-alphabet-sounds', 'lesson-a1-greetings'],
      },
      {
        id: 'mod-a2-sentence-basics',
        trackId: 'track-a-foundations',
        titleEn: 'Basic Sentence Architecture',
        titleBn: 'বেসিক বাক্য গঠন: Subject ও Be Verb',
        descriptionBn: 'I am, You are, He/She is দিয়ে নিজের পরিচয় ও সাধারণ অবস্থা প্রকাশ করার নিয়ম।',
        cefrLevel: 'A1',
        orderIndex: 2,
        lessonIds: ['lesson-a1-be-verbs', 'lesson-a1-articles-nouns'],
      },
    ],
  },
  {
    id: 'track-b-beginner-comm',
    code: 'TRACK-B',
    titleEn: 'Beginner Daily Communication',
    titleBn: 'দৈনন্দিন কথপোকথন ও স্পোকেন ইংরেজি',
    taglineBn: 'প্রাত্যহিক জীবনের অভ্যাসের কথা বলা এবং সাবলীলভাবে প্রশ্ন করা শিখুন',
    cefrLevelRange: 'A1 to A2',
    descriptionBn: 'সকাল থেকে রাত পর্যন্ত রুটিন, পরিবার, কেনাকাটা এবং সাধারণ অনুরোধ নিয়ে কথা বলার বাস্তবসম্মত প্র্যাকটিস।',
    modules: [
      {
        id: 'mod-b1-daily-routine',
        trackId: 'track-b-beginner-comm',
        titleEn: 'Routines & Habitual Actions',
        titleBn: 'দৈনন্দিন রুটিন ও অভ্যাস প্রকাশ (Present Simple)',
        descriptionBn: 'Do / Does, Don’t / Doesn’t ব্যবহার করে প্রশ্ন ও উত্তর দেওয়ার কৌশল।',
        cefrLevel: 'A1',
        orderIndex: 1,
        lessonIds: [],
      },
    ],
  },
  {
    id: 'track-c-elementary-grammar',
    code: 'TRACK-C',
    titleEn: 'Grammar Accuracy & Sentence Lab',
    titleBn: 'ব্যাকরণগত নির্ভুলতা ও বাক্য বিশ্লেষণ',
    taglineBn: 'টেন্সের ভুল এড়িয়ে শুদ্ধ ও শক্তিশালী ইংরেজি বাক্য তৈরি করুন',
    cefrLevelRange: 'A2 to B1',
    descriptionBn: 'টেন্সের তুলনা, মোডাল ভার্ব, প্রিপজিশন এবং বাক্যের গভীর গঠন শেখার জন্য বিস্তারিত পাঠশালা।',
    modules: [
      {
        id: 'mod-c1-tenses',
        trackId: 'track-c-elementary-grammar',
        titleEn: 'Mastering Time & Tenses',
        titleBn: 'টেন্সের সঠিক ব্যবহার ও পার্থক্য',
        descriptionBn: 'Present Continuous বনাম Simple, এবং Past Simple এর নির্ভুল প্রয়োগ।',
        cefrLevel: 'A2',
        orderIndex: 1,
        lessonIds: [],
      },
    ],
  },
  {
    id: 'track-d-intermediate',
    code: 'TRACK-D',
    titleEn: 'Intermediate Fluency & Structure',
    titleBn: 'মধ্যবর্তী সাবলীলতা ও জটিল বাক্যরীতি',
    taglineBn: 'প্যাসিভ ভয়েস ও কন্ডিশনাল ব্যবহার করে বুদ্ধিদীপ্ত ইংরেজি বলুন ও লিখুন',
    cefrLevelRange: 'B1 to B2',
    descriptionBn: 'ফরমাল যোগাযোগ, অফিস কমিউনিকেশন এবং মতামত প্রকাশের জন্য কন্ডিশনাল ও ভয়েস চেঞ্জ।',
    modules: [
      {
        id: 'mod-d1-conditionals',
        trackId: 'track-d-intermediate',
        titleEn: 'Conditionals & Passive Voice',
        titleBn: 'শর্তসাপেক্ষ বাক্য ও কর্মবাচ্য (Passive Voice)',
        descriptionBn: 'If-clauses এবং অফিসিয়াল লেখায় প্যাসিভ রূপান্তর।',
        cefrLevel: 'B1',
        orderIndex: 1,
        lessonIds: [],
      },
    ],
  },
  {
    id: 'track-f-ielts-prep',
    code: 'TRACK-F',
    titleEn: 'IELTS Academic & General Training Center',
    titleBn: 'আইইএলটিএস প্রস্তুতি কেন্দ্র (একাডেমিক ও জেনারেল)',
    taglineBn: 'ব্যান্ড ৭+ স্কোর অর্জনের সুনির্দিষ্ট কৌশল, মক প্র্যাকটিস ও রুব্রিক বিশ্লেষণ',
    cefrLevelRange: 'B1 to C1 (Band 5.5 - 8.5)',
    descriptionBn: 'লিসেনিং, রিডিং, রাইটিং টাস্ক ১ ও ২, এবং স্পিকিং কিউ-কার্ডের সম্পূর্ণ সিলেবাস ও মডেল উত্তর।',
    modules: [
      {
        id: 'mod-f1-ielts-core',
        trackId: 'track-f-ielts-prep',
        titleEn: 'IELTS Assessment & Task Masterclass',
        titleBn: 'আইইএলটিএস সার্বিক কাঠামো ও টাস্ক মাস্টারক্লাস',
        descriptionBn: 'Writing Task 1 চার্ট বিশ্লেষণ, Task 2 এসে প্ল্যানিং এবং Speaking পার্ট ১-৩ অনুশীলন।',
        cefrLevel: 'B2',
        orderIndex: 1,
        lessonIds: ['lesson-f1-ielts-foundations'],
      },
    ],
  },
];

export const INITIAL_LESSONS: LessonContent[] = [
  {
    id: 'lesson-a1-alphabet-sounds',
    courseId: 'track-a-foundations',
    moduleId: 'mod-a1-alphabet',
    trackId: 'track-a-foundations',
    titleEn: 'English Alphabet, Phonics & Letter Sounds',
    titleBn: 'ইংরেজি বর্ণমালা ও প্রাথমিক উচ্চারণ সচেতনতা',
    descriptionBn: 'ইংরেজি ২৬টি অক্ষরের সঠিক ধ্বনি এবং স্বরবর্ণ (Vowel) বনাম ব্যঞ্জনবর্ণ (Consonant) এর পার্থক্য।',
    cefrLevel: 'Pre-A1',
    orderIndex: 1,
    estimatedMinutes: 10,
    learningObjectivesBn: [
      'ইংরেজি ২৬টি অক্ষরের সঠিক উচ্চারণ চিনতে ও বলতে পারা।',
      '৫টি মূল Vowel (A, E, I, O, U) এর শর্ট ও লং সাউন্ডের পার্থক্য বোঝা।',
      'সহজ ইংরেজি ৩ বর্ণের শব্দ (CVC Words) শুদ্ধভাবে উচ্চারণ করতে পারা।',
    ],
    prerequisites: [],
    theoryBanglaMarkdown: `
### ইংরেজি বর্ণমালা ও উচ্চারণের মূল সূত্র

ইংরেজিতে মোট **২৬টি বর্ণ (Letter)** রয়েছে। এদের মধ্যে:
1. **Vowels (স্বরবর্ণ):** A, E, I, O, U (এবং কখনো কখনো Y)
2. **Consonants (ব্যঞ্জনবর্ণ):** বাকি ২১টি বর্ণ

#### কেন বাংলা ও ইংরেজির উচ্চারণে তারতম্য হয়?
বাংলায় প্রতিটি অক্ষরের উচ্চারণ প্রায় নির্দিষ্ট থাকে (যেমন: 'ক' সর্বত্র 'ক')। কিন্তু ইংরেজিতে একই বর্ণ শব্দভেদে ভিন্ন শব্দ উচ্চারণ তৈরি করতে পারে।
- যেমন **'C'** কখনো **'ক'** (Cat /kæt/) আবার কখনো **'স'** (City /ˈsɪti/) হিসেবে উচ্চারিত হয়।
  - **সূত্র:** C এর পরে যদি **e, i, বা y** থাকে, তবে তার উচ্চারণ হয় **'স'** (যেমন: Cell, Circle, Cyan)। অন্যথায় তার উচ্চারণ হয় **'ক'** (যেমন: Cat, Cup, Cold)।

#### ৩ অক্ষরের শব্দ তৈরির নিয়ম (CVC: Consonant-Vowel-Consonant):
- **C - A - T** = Cat (ক্যাট - বিড়াল)
- **B - E - D** = Bed (বেড - বিছানা)
- **S - I - T** = Sit (সিট - বসা)
- **H - O - T** = Hot (হট - গরম)
- **S - U - N** = Sun (সান - সূর্য)
    `,
    vocabularySpotlight: ['vocab-be', 'vocab-speak'],
    grammarRules: [
      {
        ruleTitleBn: 'C-এর উচ্চারণ সূত্র',
        ruleExplanationBn: 'C এর পরে E, I বা Y থাকলে "স" এবং বাকি ক্ষেত্রে "ক" উচ্চারিত হয়।',
        formula: 'C + (E/I/Y) = /s/ ; C + (A/O/U/Consonant) = /k/',
        examples: [
          { en: 'City, Center, Cycle', bn: 'সিটি, সেন্টার, সাইকেল (স ধ্বনি)' },
          { en: 'Cat, Come, Cut', bn: 'ক্যাট, কাম, কাট (ক ধ্বনি)' },
        ],
        commonMistakes: [
          {
            wrong: 'Circle pronounced as Kircle',
            right: 'Circle /ˈsɜːrkəl/',
            explanationBn: 'C-এর পর I থাকায় এটি "স" হবে, "ক" নয়।',
          },
        ],
      },
    ],
    exercises: {
      id: 'ex-a1-1',
      title: 'Alphabet & Phonics Check',
      instructionBn: 'প্রশ্নগুলো পড়ে সঠিক উত্তর নির্বাচন করুন বা শূন্যস্থান পূরণ করুন:',
      questions: [
        {
          id: 'q-a1-1',
          type: 'multiple-choice',
          questionPromptEn: 'Which letter in English is a vowel?',
          questionPromptBn: 'নিচের কোন অক্ষরটি একটি Vowel (স্বরবর্ণ)?',
          options: [
            { id: 'opt1', textEn: 'B', isCorrect: false },
            { id: 'opt2', textEn: 'E', isCorrect: true },
            { id: 'opt3', textEn: 'F', isCorrect: false },
            { id: 'opt4', textEn: 'T', isCorrect: false },
          ],
          explanationEn: 'The vowels are A, E, I, O, U. Hence, "E" is a vowel.',
          explanationBn: 'ইংরেজির ৫টি মূল Vowel হলো A, E, I, O, U। তাই "E" সঠিক উত্তর।',
          difficulty: 'easy',
          points: 10,
        },
        {
          id: 'q-a1-2',
          type: 'multiple-choice',
          questionPromptEn: 'In the word "Center", what sound does the letter "C" produce?',
          questionPromptBn: '"Center" শব্দটিতে "C" বর্ণের উচ্চারণ কেমন হবে?',
          options: [
            { id: 'opt-c1', textEn: '/s/ (স এর মতো)', isCorrect: true },
            { id: 'opt-c2', textEn: '/k/ (ক এর মতো)', isCorrect: false },
            { id: 'opt-c3', textEn: '/tʃ/ (চ এর মতো)', isCorrect: false },
          ],
          explanationEn: 'Because "C" is followed by "e", it makes an /s/ sound.',
          explanationBn: 'C-এর পর E থাকায় এর উচ্চারণ "স" (Soft C) হবে।',
          difficulty: 'easy',
          points: 10,
        },
        {
          id: 'q-a1-3',
          type: 'fill-in-the-blank',
          questionPromptEn: 'Fill in the missing letter for the word "S_N" (সূর্য):',
          questionPromptBn: '"সূর্য" বোঝাতে শূন্যস্থানে কোন Vowel টি বসবে?',
          acceptedAnswers: ['u', 'U'],
          explanationEn: 'The word for সূর্য is Sun (S-U-N).',
          explanationBn: 'সূর্য বোঝাতে ইংরেজিতে S-U-N (Sun) ব্যবহৃত হয়।',
          difficulty: 'easy',
          points: 10,
        },
      ],
    },
    version: 1,
    status: 'published',
    sourceProvenance: 'FluentStep Primary Curriculum Team',
    contentHash: computeFingerprint('lesson-a1-alphabet-sounds'),
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'lesson-a1-greetings',
    courseId: 'track-a-foundations',
    moduleId: 'mod-a1-alphabet',
    trackId: 'track-a-foundations',
    titleEn: 'Essential Greetings & Self-Introduction',
    titleBn: 'প্রাথমিক সম্ভাষণ ও নিজের পরিচয় দেওয়া',
    descriptionBn: 'পরিচিত বা অপিরিচিত কারো সাথে প্রথম দেখা হলে কীভাবে কুশল বিনিময় করতে হয় এবং নিজের নাম বলতে হয়।',
    cefrLevel: 'Pre-A1',
    orderIndex: 2,
    estimatedMinutes: 12,
    learningObjectivesBn: [
      'সকাল, দুপুর ও সন্ধ্যার সম্ভাষণ শুদ্ধভাবে বলতে পারা।',
      '"Hello, my name is..." ব্যবহার করে নিজের পরিচয় দেওয়া।',
      'কারো কুশল জানতে চেয়ে "How are you?" এবং উত্তর দেওয়া।',
    ],
    prerequisites: ['lesson-a1-alphabet-sounds'],
    theoryBanglaMarkdown: `
### ইংরেজি সম্ভাষণ (Greetings):

1. **সাধারণ সম্ভাষণ:**
   - **Hello!** (হ্যালো!) - যেকোনো পরিস্থিতিতে ব্যবহার করা যায়।
   - **Hi!** (হাই!) - বন্ধু বা পরিচিতদের সাথে ইনফরমাল পরিবেশে।

2. **সময়ভিত্তিক সম্ভাষণ:**
   - **Good morning** (শুভ সকাল) - ঘুম থেকে ওঠার পর থেকে দুপুর ১২টা পর্যন্ত।
   - **Good afternoon** (শুভ অপরাহ্ন) - দুপুর ১২টা থেকে বিকেল ৫টা পর্যন্ত।
   - **Good evening** (শুভ সন্ধ্যা) - বিকেল ৫টা থেকে রাত পর্যন্ত দেখা করার সময়।
   - *(নোট: কারো সাথে রাতে দেখা হলে Good night বলা যায় না; বিদায় নেওয়ার সময় Good night বলতে হয়)*

3. **কুশল বিনিময়:**
   - প্রশ্ন: **How are you?** (আপনি কেমন আছেন?)
   - উত্তর: **I am fine, thank you. And you?** (আমি ভালো আছি, ধন্যবাদ। আর আপনি?)
    `,
    vocabularySpotlight: ['vocab-be'],
    grammarRules: [
      {
        ruleTitleBn: 'নিজের নাম বলার কাঠামো',
        ruleExplanationBn: 'নাম বলার ক্ষেত্রে "My name is [Name]" অথবা "I am [Name]" ব্যবহৃত হয়।',
        formula: 'My name is + [Your Name] / I am + [Your Name]',
        examples: [
          { en: 'My name is Tanvir.', bn: 'আমার নাম তানভীর।' },
          { en: 'I am Nusrat.', bn: 'আমি নুসরাত।' },
        ],
        commonMistakes: [
          {
            wrong: 'Myself Tanvir',
            right: 'I am Tanvir / My name is Tanvir',
            explanationBn: 'ইংরেজিতে বাক্য শুরু করার সময় "Myself..." দিয়ে পরিচয় দেওয়া ব্যাকরণগতভাবে ভুল।',
          },
        ],
      },
    ],
    exercises: {
      id: 'ex-a1-2',
      title: 'Greetings & Introduction Quiz',
      instructionBn: 'সঠিক উত্তরটি বাছাই করুন:',
      questions: [
        {
          id: 'q-a1-g1',
          type: 'multiple-choice',
          questionPromptEn: 'Which sentence is grammatically correct for introducing yourself?',
          questionPromptBn: 'নিজের পরিচয় দেওয়ার ক্ষেত্রে নিচের কোন বাক্যটি সঠিক?',
          options: [
            { id: 'opt1', textEn: 'Myself Rahim.', isCorrect: false },
            { id: 'opt2', textEn: 'My name is Rahim.', isCorrect: true },
            { id: 'opt3', textEn: 'I name Rahim.', isCorrect: false },
          ],
          explanationEn: '"My name is Rahim" or "I am Rahim" is the correct standard structure.',
          explanationBn: 'নিজের নাম প্রকাশ করতে "My name is..." অথবা "I am..." বলতে হয়।',
          difficulty: 'easy',
          points: 10,
        },
        {
          id: 'q-a1-g2',
          type: 'reorder-sentence',
          questionPromptEn: 'Arrange the tokens into a proper greeting response: [thank, fine, am, I, you]',
          questionPromptBn: 'শব্দগুলো সাজিয়ে সঠিক বাক্য তৈরি করুন:',
          acceptedAnswers: ['I am fine thank you', 'I am fine, thank you'],
          explanationEn: 'The natural polite response is: "I am fine, thank you."',
          explanationBn: 'সঠিক বিন্যাস: "I am fine, thank you." (আমি ভালো আছি, ধন্যবাদ)।',
          difficulty: 'easy',
          points: 10,
        },
      ],
    },
    version: 1,
    status: 'published',
    sourceProvenance: 'FluentStep Primary Curriculum Team',
    contentHash: computeFingerprint('lesson-a1-greetings'),
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'lesson-a1-be-verbs',
    courseId: 'track-a-foundations',
    moduleId: 'mod-a2-sentence-basics',
    trackId: 'track-a-foundations',
    titleEn: 'Subject Pronouns & The Verb "Be" (am / is / are)',
    titleBn: 'Subject Pronoun ও Be Verb এর সঠিক ব্যবহার',
    descriptionBn: 'আমি, তুমি, সে, আমরা দিয়ে পরিচয় ও অবস্থা প্রকাশে am, is, are এর নির্ভুল প্রয়োগ।',
    cefrLevel: 'A1',
    orderIndex: 3,
    estimatedMinutes: 15,
    learningObjectivesBn: [
      'I, You, He, She, It, We, They এর সাথে am, is, are এর সম্পর্ক বোঝা।',
      'বাংলায় ক্রিয়া উহ্য থাকলেও ইংরেজিতে Be Verb এর অপরিহার্যতা জানা।',
      'হাঁ-সূচক, না-সূচক (Negative) ও প্রশ্নবোধক (Interrogative) বাক্য তৈরি করা।',
    ],
    prerequisites: ['lesson-a1-greetings'],
    theoryBanglaMarkdown: `
### Be Verb (am / is / are) এর মূল জাদু

বাংলা বাক্যে অনেক সময় "হওয়া" ক্রিয়াটি লুকিয়ে থাকে।
- বাংলা: "আমি একজন শিক্ষক।" (এখানে কোনো ক্রিয়াপদ বা verb সরাসরি নেই)
- ইংরেজি: **"I am a teacher."** (এখানে অবশ্যই **am** ব্যবহার করতে হবে)

#### Subject অনুসারে Be Verb এর নিয়ম:
| Subject Pronoun | Be Verb | উদাহরণ | বাংলা অর্থ |
|---|---|---|---|
| **I** (আমি) | **am** | I am ready. | আমি প্রস্তুত। |
| **You** (তুমি / আপনারা) | **are** | You are smart. | তুমি বুদ্ধিমান। |
| **He / She / It** (সে / ইহা) | **is** | He is happy. | সে খুশি। |
| **We** (আমরা) | **are** | We are learners. | আমরা শিক্ষার্থী। |
| **They** (তারা) | **are** | They are students. | তারা ছাত্র-ছাত্রী। |

#### না-সূচক (Negative) বাক্য:
Be Verb এর পর শুধু একটি **not** বসিয়ে দিন:
- I am **not** tired. (আমি ক্লান্ত নই।)
- She is **not** at home. (সে বাড়িতে নেই।)

#### প্রশ্নবোধক (Question) বাক্য:
Be Verb টি বাক্যের শুরুতে নিয়ে আসুন:
- **Are you** ready? (তুমি কি প্রস্তুত?)
- **Is he** a doctor? (তিনি কি একজন ডাক্তার?)
    `,
    vocabularySpotlight: ['vocab-be', 'vocab-achieve'],
    grammarRules: [
      {
        ruleTitleBn: 'Subject-Verb Be Agreement',
        ruleExplanationBn: 'I এর সাথে am, He/She/It/Singular এর সাথে is, এবং You/We/They/Plural এর সাথে are বসে।',
        formula: 'Subject + am/is/are + Complement',
        examples: [
          { en: 'He is my friend.', bn: 'সে আমার বন্ধু।' },
          { en: 'They are in Dhaka.', bn: 'তারা ঢাকায় আছে।' },
        ],
        commonMistakes: [
          {
            wrong: 'He are student / I is happy',
            right: 'He is a student / I am happy',
            explanationBn: 'Third person singular এর সাথে সর্বদা is এবং I এর সাথে am বসবে।',
          },
        ],
      },
    ],
    exercises: {
      id: 'ex-a1-3',
      title: 'Be Verb Mastery Check',
      instructionBn: 'সঠিক Be Verb টি নির্বাচন করুন:',
      questions: [
        {
          id: 'q-be-1',
          type: 'multiple-choice',
          questionPromptEn: 'She ___ very talented in English.',
          questionPromptBn: 'শূন্যস্থানে কোন Verb টি বসবে?',
          options: [
            { id: 'opt1', textEn: 'am', isCorrect: false },
            { id: 'opt2', textEn: 'is', isCorrect: true },
            { id: 'opt3', textEn: 'are', isCorrect: false },
          ],
          explanationEn: '"She" is third-person singular, which pairs with "is".',
          explanationBn: '"She" হলো Third-person singular, তাই এর সাথে "is" বসবে।',
          difficulty: 'easy',
          points: 10,
        },
        {
          id: 'q-be-2',
          type: 'fill-in-the-blank',
          questionPromptEn: 'I ___ proud of my achievements.',
          questionPromptBn: '"I" এর সাথে Be Verb হিসেবে কী বসবে?',
          acceptedAnswers: ['am'],
          explanationEn: 'The pronoun "I" always takes "am" in present simple.',
          explanationBn: 'Present Simple এ "I" এর সাথে সর্বদা "am" বসে।',
          difficulty: 'easy',
          points: 10,
        },
        {
          id: 'q-be-3',
          type: 'reorder-sentence',
          questionPromptEn: 'Reorder: [ready, Are, exam, the, for, you]',
          questionPromptBn: 'প্রশ্নবোধক বাক্য তৈরি করতে সাজান:',
          acceptedAnswers: [
            'Are you ready for the exam',
            'Are you ready for the exam?',
          ],
          explanationEn: 'Question structure: Be Verb + Subject + Adjective + Prepositional Phrase.',
          explanationBn: 'প্রশ্নবোধক বাক্যের সঠিক ক্রম: "Are you ready for the exam?"',
          difficulty: 'medium',
          points: 10,
        },
      ],
    },
    version: 1,
    status: 'published',
    sourceProvenance: 'FluentStep Primary Curriculum Team',
    contentHash: computeFingerprint('lesson-a1-be-verbs'),
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'lesson-a1-articles-nouns',
    courseId: 'track-a-foundations',
    moduleId: 'mod-a2-sentence-basics',
    trackId: 'track-a-foundations',
    titleEn: 'Articles (a / an / the) & Noun Forms',
    titleBn: 'আর্টিকেল (a, an, the) ও বিশেষ্য পদের রূপ',
    descriptionBn: 'কখন a এবং an ব্যবহার করতে হবে, এবং the এর নির্দিষ্টতা ও বহুবচনের নিয়ম।',
    cefrLevel: 'A1',
    orderIndex: 4,
    estimatedMinutes: 14,
    learningObjectivesBn: [
      'Vowel sound বনাম Consonant sound এর আগে a ও an এর নিয়ম আয়ত্ত করা।',
      'The এর নির্দিষ্ট নির্দেশক ভূমিকা বোঝা।',
      'Singular থেকে Plural করার সাধারণ ও ব্যতিক্রমী নিয়ম চেনা।',
    ],
    prerequisites: ['lesson-a1-be-verbs'],
    theoryBanglaMarkdown: `
### আর্টিকেল ব্যবহারের রহস্য: সাউন্ড বা ধ্বনিই প্রধান!

অনেকেই মনে করেন অক্ষরের চেহারাই সব, কিন্তু ব্যাকরণের মূল নিয়ম হলো **উচ্চারণের ধ্বনি (Sound)**:
1. **'a' বসে Consonant Sound (ব্যঞ্জনধ্বনি)-এর আগে:**
   - a boy, a car, a pen
   - **ব্যতিক্রমী উদাহরণ:** *a university* (কারণ এর উচ্চারণ 'ইউ' বা /juː/, যা ব্যঞ্জনধ্বনির মতো)।
2. **'an' বসে Vowel Sound (স্বরধ্বনি)-এর আগে:**
   - an apple, an egg, an umbrella
   - **ব্যতিক্রমী উদাহরণ:** *an honest man* (কারণ 'h' অনুচ্চারিত থাকে, উচ্চারণ শুরু হয় 'অ' দিয়ে)।
3. **'the' বসে নির্দিষ্ট ব্যক্তি বা বস্তুর ক্ষেত্রে:**
   - I saw a cat. **The cat** was black. (দ্বিতীয়বার নির্দিষ্ট করায় 'the' বসলো)।
    `,
    vocabularySpotlight: ['vocab-essential'],
    grammarRules: [
      {
        ruleTitleBn: 'Vowel Sound Rule for Articles',
        ruleExplanationBn: 'শব্দটির প্রথম উচ্চারণ যদি স্বরধ্বনির (Vowel Sound) মতো হয়, তবে an বসবে।',
        formula: 'an + [Vowel Sound word] ; a + [Consonant Sound word]',
        examples: [
          { en: 'She is an honest officer.', bn: 'তিনি একজন সৎ কর্মকর্তা।' },
          { en: 'He studies at a university.', bn: 'সে একটি বিশ্ববিদ্যালয়ে পড়াশোনা করে।' },
        ],
        commonMistakes: [
          {
            wrong: 'a apple / an university',
            right: 'an apple / a university',
            explanationBn: 'Apple এর উচ্চারণ স্বরধ্বনি তাই an হবে, আর University এর উচ্চারণ /juː/ তাই a হবে।',
          },
        ],
      },
    ],
    exercises: {
      id: 'ex-a1-4',
      title: 'Article Precision Practice',
      instructionBn: 'সঠিক আর্টিকেল বেছে নিন:',
      questions: [
        {
          id: 'q-art-1',
          type: 'multiple-choice',
          questionPromptEn: 'She bought ___ umbrella because it was raining.',
          questionPromptBn: 'Umbrella-এর পূর্বে কোন আর্টিকেল বসবে?',
          options: [
            { id: 'opt1', textEn: 'a', isCorrect: false },
            { id: 'opt2', textEn: 'an', isCorrect: true },
            { id: 'opt3', textEn: 'the', isCorrect: false },
          ],
          explanationEn: '"Umbrella" begins with a vowel sound /ʌ/, so use "an".',
          explanationBn: '"Umbrella" শব্দটি স্বরধ্বনি /ʌ/ দিয়ে শুরু হওয়ায় এর পূর্বে "an" বসবে।',
          difficulty: 'easy',
          points: 10,
        },
      ],
    },
    version: 1,
    status: 'published',
    sourceProvenance: 'FluentStep Primary Curriculum Team',
    contentHash: computeFingerprint('lesson-a1-articles-nouns'),
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'lesson-f1-ielts-foundations',
    courseId: 'track-f-ielts-prep',
    moduleId: 'mod-f1-ielts-core',
    trackId: 'track-f-ielts-prep',
    titleEn: 'IELTS Band Scale, 4 Modules & Examiner Rubric',
    titleBn: 'আইইএলটিএস ব্যান্ড স্কেল ও পরীক্ষকের রুব্রিক বিশ্লেষণ',
    descriptionBn: 'Listening, Reading, Writing ও Speaking এ ব্যান্ড ৭+ স্কোর করার গোপন মাপকাঠি।',
    cefrLevel: 'B2',
    orderIndex: 1,
    estimatedMinutes: 20,
    learningObjectivesBn: [
      'আইইএলটিএস ০-৯ ব্যান্ড স্কেল এবং প্রতিটি ব্যান্ডের অর্থ পরিষ্কারভাবে বোঝা।',
      'Writing ও Speaking এর ৪টি অফিসিয়াল এসেসমেন্ট ক্রাইটেরিয়া চেনা।',
      'সাধারণ ভুলগুলো চিহ্নিত করে প্রথম প্রচেষ্টাতেই টার্গেট ব্যান্ড অর্জন করা।',
    ],
    prerequisites: [],
    theoryBanglaMarkdown: `
### আইইএলটিএস পরীক্ষার মূল দর্শন ও সতর্কতা

আইইএলটিএস (IELTS) কোনো সাধারণ ব্যাকরণ পরীক্ষা নয়; এটি আন্তর্জাতিক পরিবেশে কার্যকরভাবে ইংরেজি ব্যবহারের সক্ষমতার পরীক্ষা।
*সতর্কবার্তা: ফ্লুয়েন্টস্টেপ বিডি একটি স্বাধীন প্ল্যাটফর্ম এবং এটি কেমব্রিজ বা ব্রিটিশ কাউন্সিলের অফিসিয়াল পরীক্ষা নয়; এখানে প্রদত্ত ব্যান্ড স্কোর অনুমিত অনুশীলন নির্দেশক।*

#### ৪টি মূল্যায়ন মানদণ্ড (Writing ও Speaking):
1. **TR / TA (Task Response / Task Achievement):** প্রশ্নের সব অংশ পুরোপুরি ও প্রাসঙ্গিকভাবে উত্তর দিয়েছেন কি না।
2. **CC (Coherence and Cohesion):** লেখার প্যারাগ্রাফ ও আইডিয়াগুলো পরস্পরের সাথে যুক্ত কি না এবং পড়ার প্রবাহ কেমন।
3. **LR (Lexical Resource):** উন্নত ও উপযুক্ত ভোকাবুলারি, নির্ভুল বানান ও কলকেশন ব্যবহার।
4. **GRA (Grammatical Range and Accuracy):** সিম্পল ও কমপ্লেক্স বাক্যের বৈচিত্র্য এবং ব্যাকরণগত ভুলহীনতা।
    `,
    vocabularySpotlight: ['vocab-significant', 'vocab-analyze'],
    grammarRules: [
      {
        ruleTitleBn: 'Complex Sentence Structure for Band 7+',
        ruleExplanationBn: 'যদিও বা যদিওবা (Although/While) দিয়ে কমপ্লেক্স বাক্য তৈরি করলে GRA স্কোর বৃদ্ধি পায়।',
        formula: 'Although + Clause 1, Clause 2',
        examples: [
          {
            en: 'Although online learning provides immense flexibility, face-to-face interaction remains vital.',
            bn: 'যদিও অনলাইন শিক্ষা বিপুল নমনীয়তা প্রদান করে, তবুও সরাসরি যোগাযোগ অপরিহার্য থেকে যায়।',
          },
        ],
        commonMistakes: [
          {
            wrong: 'Although online learning is good, but offline is better.',
            right: 'Although online learning is good, offline is better.',
            explanationBn: 'Although ব্যবহার করলে বাক্যে পুনরায় "but" ব্যবহার করা মারাত্মক ভুল।',
          },
        ],
      },
    ],
    exercises: {
      id: 'ex-f1-1',
      title: 'IELTS Rubric & Strategy Quiz',
      instructionBn: 'সঠিক উত্তর নির্বাচন করুন:',
      questions: [
        {
          id: 'q-ielts-1',
          type: 'multiple-choice',
          questionPromptEn: 'Which assessment criterion evaluates your paragraph organization and logical flow in IELTS Writing?',
          questionPromptBn: 'আইইএলটিএস রাইটিংয়ে প্যারাগ্রাফ বিন্যাস ও যৌক্তিক প্রবাহ কোন ক্রাইটেরিয়ায় মাপা হয়?',
          options: [
            { id: 'opt1', textEn: 'Lexical Resource (LR)', isCorrect: false },
            { id: 'opt2', textEn: 'Coherence and Cohesion (CC)', isCorrect: true },
            { id: 'opt3', textEn: 'Grammatical Range (GRA)', isCorrect: false },
          ],
          explanationEn: 'Coherence and Cohesion (CC) measures the clarity and logical progression of ideas and paragraphs.',
          explanationBn: 'Coherence and Cohesion (CC) এর মাধ্যমে আইডিয়াগুলোর স্বচ্ছতা ও প্যারাগ্রাফের যৌক্তিক সংযোগ মূল্যায়ন করা হয়।',
          difficulty: 'medium',
          points: 10,
        },
      ],
    },
    version: 1,
    status: 'published',
    sourceProvenance: 'FluentStep IELTS Master Faculty',
    contentHash: computeFingerprint('lesson-f1-ielts-foundations'),
    updatedAt: '2026-01-01T00:00:00Z',
  },
];
