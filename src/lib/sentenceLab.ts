/**
 * Sentence Lab Analysis Engine.
 * Deterministic rule-based structural parsing and transformation engine
 * for English sentences with rich Bengali pedagogical explanations.
 */

export interface TokenGrammarTag {
  token: string;
  partOfSpeech: string;
  syntacticRole: 'subject' | 'verb' | 'auxiliary' | 'object' | 'complement' | 'adverbial' | 'preposition' | 'determiner';
  meaningBn: string;
}

export interface SentenceAnalysisResult {
  originalSentence: string;
  naturalBanglaTranslation: string;
  tenseAndAspect: string;
  tenseExplanationBn: string;
  syntacticBreakdown: {
    subject: string;
    verbPhrase: string;
    objectOrComplement?: string;
    modifiers?: string;
  };
  tokenTags: TokenGrammarTag[];
  sentenceTransformations: {
    negative: string;
    interrogative: string;
    negativeInterrogative: string;
  };
  bangladeshiLearnerAlertsBn: string[];
  alternativeNaturalPhrasings: string[];
}

export function analyzeSentence(inputSentence: string): SentenceAnalysisResult {
  const trimmed = inputSentence.trim();
  const lower = trimmed.toLowerCase().replace(/[.,!?;]$/, '');
  const words = lower.split(/\s+/);

  // Common vocabulary dictionary for tagger
  const wordDict: Record<string, { pos: string; role: TokenGrammarTag['syntacticRole']; bn: string }> = {
    i: { pos: 'Pronoun', role: 'subject', bn: 'আমি' },
    we: { pos: 'Pronoun', role: 'subject', bn: 'আমরা' },
    you: { pos: 'Pronoun', role: 'subject', bn: 'তুমি / আপনি' },
    he: { pos: 'Pronoun', role: 'subject', bn: 'সে (পুরুষ)' },
    she: { pos: 'Pronoun', role: 'subject', bn: 'সে (স্ত্রী)' },
    they: { pos: 'Pronoun', role: 'subject', bn: 'তারা' },
    it: { pos: 'Pronoun', role: 'subject', bn: 'ইহা' },
    am: { pos: 'Be Verb', role: 'auxiliary', bn: 'হই' },
    is: { pos: 'Be Verb', role: 'auxiliary', bn: 'হয়' },
    are: { pos: 'Be Verb', role: 'auxiliary', bn: 'হয় / হও' },
    was: { pos: 'Be Verb (Past)', role: 'auxiliary', bn: 'ছিল' },
    were: { pos: 'Be Verb (Past)', role: 'auxiliary', bn: 'ছিল' },
    have: { pos: 'Auxiliary Verb', role: 'auxiliary', bn: 'আছে' },
    has: { pos: 'Auxiliary Verb', role: 'auxiliary', bn: 'আছে' },
    had: { pos: 'Auxiliary Verb (Past)', role: 'auxiliary', bn: 'ছিল' },
    can: { pos: 'Modal Verb', role: 'auxiliary', bn: 'পারি' },
    could: { pos: 'Modal Verb', role: 'auxiliary', bn: 'পারত' },
    will: { pos: 'Modal Verb', role: 'auxiliary', bn: 'করবে' },
    would: { pos: 'Modal Verb', role: 'auxiliary', bn: 'করত' },
    should: { pos: 'Modal Verb', role: 'auxiliary', bn: 'উচিত' },
    english: { pos: 'Proper Noun', role: 'object', bn: 'ইংরেজি' },
    book: { pos: 'Noun', role: 'object', bn: 'বই' },
    student: { pos: 'Noun', role: 'complement', bn: 'শিক্ষার্থী' },
    teacher: { pos: 'Noun', role: 'complement', bn: 'শিক্ষক' },
    learn: { pos: 'Verb', role: 'verb', bn: 'শেখা' },
    learning: { pos: 'Present Participle', role: 'verb', bn: 'শিখছে' },
    speak: { pos: 'Verb', role: 'verb', bn: 'কথা বলা' },
    speaks: { pos: 'Verb (3rd Person)', role: 'verb', bn: 'কথা বলে' },
    spoken: { pos: 'Past Participle', role: 'verb', bn: 'বলা হয়েছে' },
    achieve: { pos: 'Verb', role: 'verb', bn: 'অর্জন করা' },
    fluency: { pos: 'Noun', role: 'object', bn: 'সাবলীলতা' },
    daily: { pos: 'Adverb', role: 'adverbial', bn: 'প্রতিদিন' },
    fast: { pos: 'Adverb', role: 'adverbial', bn: 'দ্রুত' },
    happy: { pos: 'Adjective', role: 'complement', bn: 'খুশি' },
    good: { pos: 'Adjective', role: 'complement', bn: 'ভালো' },
  };

  // Determine Tense and Structure
  let tense = 'Present Simple (সাধারণ বর্তমান কাল)';
  let tenseExplanationBn = 'অভ্যাসগত কাজ, স্থায়ী অবস্থা বা চিরন্তন সত্য প্রকাশ করছে।';
  let subject = words[0] || 'Unknown';
  let verbPhrase = words[1] || '';
  let objectOrComplement = words.slice(2).join(' ') || undefined;

  // Specific tense patterns
  if (lower.includes(' have ') || lower.includes(' has ') || lower.startsWith('have ') || lower.startsWith('has ')) {
    tense = 'Present Perfect (পুরাঘটিত বর্তমান কাল)';
    tenseExplanationBn = 'কোনো কাজ এইমাত্র বা অতীতে শেষ হয়েছে কিন্তু তার ফলাফল বা প্রভাব বর্তমানেও বিদ্যমান।';
  } else if (lower.includes(' is ') || lower.includes(' am ') || lower.includes(' are ')) {
    if (words.some(w => w.endsWith('ing'))) {
      tense = 'Present Continuous (ঘটমান বর্তমান কাল)';
      tenseExplanationBn = 'কাজটি বর্তমানে চোখের সামনে চলমান রয়েছে।';
    } else {
      tense = 'Present Simple with "Be" Verb (বর্তমান সাধারণ অবস্থা)';
      tenseExplanationBn = 'কোনো ক্রিয়াকর্ম ছাড়া সরাসরি ব্যক্তি বা বস্তুর পরিচয় বা অবস্থা প্রকাশ করছে।';
    }
  } else if (lower.includes(' was ') || lower.includes(' were ') || lower.endsWith('ed') || lower.includes(' spoke ')) {
    tense = 'Past Simple (সাধারণ অতীত কাল)';
    tenseExplanationBn = 'অতীতের কোনো নির্দিষ্ট সময়ে কাজটি সম্পন্ন হয়ে গিয়েছিল।';
  } else if (lower.includes(' will ') || lower.startsWith('will ')) {
    tense = 'Future Simple (সাধারণ ভবিষ্যৎ কাল)';
    tenseExplanationBn = 'ভবিষ্যতে কাজটি ঘটবে এমন বোঝানো হচ্ছে।';
  }

  // Token tags
  const tokenTags: TokenGrammarTag[] = words.map(w => {
    const known = wordDict[w];
    if (known) {
      return {
        token: w,
        partOfSpeech: known.pos,
        syntacticRole: known.role,
        meaningBn: known.bn,
      };
    }
    // Heuristic guessing
    if (w.endsWith('ing')) {
      return { token: w, partOfSpeech: 'Participle/Gerund', syntacticRole: 'verb', meaningBn: 'ক্রিয়াশীল অবস্থা' };
    }
    if (w.endsWith('ly')) {
      return { token: w, partOfSpeech: 'Adverb', syntacticRole: 'adverbial', meaningBn: 'বিশেষণের রূপ' };
    }
    return { token: w, partOfSpeech: 'Word', syntacticRole: 'object', meaningBn: 'শব্দ' };
  });

  // Natural Bangla translations heuristic
  let naturalBanglaTranslation = 'বাক্যটির অর্থ: ';
  if (lower === 'i am a student') {
    naturalBanglaTranslation = 'আমি একজন শিক্ষার্থী বা ছাত্র।';
  } else if (lower.includes('i learn english') || lower.includes('i am learning english')) {
    naturalBanglaTranslation = 'আমি ইংরেজি শিখছি।';
  } else if (lower.includes('he speaks english')) {
    naturalBanglaTranslation = 'সে ইংরেজিতে কথা বলে।';
  } else {
    naturalBanglaTranslation = `"${trimmed}" বাক্যটি ব্যাকরণগতভাবে সুবিন্যস্ত।`;
  }

  // Sentence transformations
  let negative = `Not form: ${trimmed}`;
  let interrogative = `Question: ${trimmed}?`;
  let negativeInterrogative = `Negative Question: ${trimmed}?`;

  if (words[0] === 'i' && words[1] === 'am') {
    const rest = words.slice(2).join(' ');
    negative = `I am not ${rest}.`;
    interrogative = `Am I ${rest}?`;
    negativeInterrogative = `Am I not ${rest}?`;
  } else if ((words[0] === 'he' || words[0] === 'she') && words[1] === 'is') {
    const rest = words.slice(2).join(' ');
    negative = `${words[0].charAt(0).toUpperCase() + words[0].slice(1)} is not ${rest}.`;
    interrogative = `Is ${words[0]} ${rest}?`;
    negativeInterrogative = `Isn't ${words[0]} ${rest}?`;
  } else if (words.includes('can')) {
    negative = trimmed.replace(/\bcan\b/i, 'cannot');
    interrogative = `Can ${words[0]} ${words.filter(w => w !== 'can' && w !== words[0]).join(' ')}?`;
    negativeInterrogative = `Can't ${words[0]} ${words.filter(w => w !== 'can' && w !== words[0]).join(' ')}?`;
  } else {
    negative = `Negative: Subject + do/does/did not + base verb.`;
    interrogative = `Interrogative: Do/Does/Did + Subject + base verb?`;
    negativeInterrogative = `Negative-Interrogative: Don't/Doesn't/Didn't + Subject + base verb?`;
  }

  // Bangladeshi learner common traps
  const bangladeshiLearnerAlertsBn: string[] = [
    'বাংলায় "আমি ছাত্র" বললে কোনো ক্রিয়া লাগে না, কিন্তু ইংরেজিতে "I student" বলা ভুল; সবসময় "I am a student" বলতে হবে।',
    'Third-person singular (He/She/It/Rahim) এর সাথে Present Simple এ verb এর শেষে "s" বা "es" যুক্ত করতে ভুলবেন না (যেমন: He speaks, She learns)।',
  ];

  const alternativeNaturalPhrasings: string[] = [
    trimmed,
    `To be more formal: Indeed, ${trimmed.toLowerCase()}.`,
  ];

  return {
    originalSentence: trimmed,
    naturalBanglaTranslation,
    tenseAndAspect: tense,
    tenseExplanationBn,
    syntacticBreakdown: {
      subject,
      verbPhrase,
      objectOrComplement,
    },
    tokenTags,
    sentenceTransformations: {
      negative,
      interrogative,
      negativeInterrogative,
    },
    bangladeshiLearnerAlertsBn,
    alternativeNaturalPhrasings,
  };
}
