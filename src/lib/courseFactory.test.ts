import test from 'node:test';
import assert from 'node:assert/strict';
import { GeneratedVocabItemSchema, GeneratedLessonSchema } from './courseFactory';

test('courseFactory: GeneratedVocabItemSchema validates valid candidate', () => {
  const sample = {
    word: 'resilient',
    pronunciationIpa: '/rɪˈzɪl.jənt/',
    partOfSpeech: 'adjective',
    primaryMeaningBn: 'স্থিতিস্থাপক বা সংকট কাটিয়ে উঠতে সক্ষম',
    cefrLevel: 'B2',
    ieltsRelevant: true,
    exampleEn: 'Bangladeshi people are known to be resilient during natural disasters.',
    exampleBn: 'প্রাকৃতিক দুর্যোগের সময় বাংলাদেশের মানুষ সংকট কাটিয়ে উঠতে সক্ষম বলে পরিচিত।',
  };

  const parseResult = GeneratedVocabItemSchema.safeParse(sample);
  assert.equal(parseResult.success, true);
});

test('courseFactory: GeneratedVocabItemSchema rejects invalid missing fields', () => {
  const invalidSample = {
    word: '', // invalid empty
    cefrLevel: 'Z99', // invalid CEFR
  };

  const parseResult = GeneratedVocabItemSchema.safeParse(invalidSample);
  assert.equal(parseResult.success, false);
});
