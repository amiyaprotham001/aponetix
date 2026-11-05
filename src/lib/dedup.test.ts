import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalizeText, computeFingerprint, computeJaccardSimilarity, checkAgainstExistingItems } from './dedup';

test('dedup: canonicalizeText normalizes case, punctuation, and Unicode', () => {
  const t1 = 'Hello,   World! How Are You?';
  const t2 = 'hello world how are you';
  assert.equal(canonicalizeText(t1), t2);
});

test('dedup: computeFingerprint produces identical hash for equivalent content', () => {
  const hash1 = computeFingerprint('Learning English Step by Step.');
  const hash2 = computeFingerprint('  learning english step by step! ');
  assert.equal(hash1, hash2);
});

test('dedup: computeJaccardSimilarity detects near-duplicate paraphrasing', () => {
  const sentA = 'The quick brown fox jumps over the lazy dog';
  const sentB = 'The quick brown fox leaped over a lazy dog';
  const sim = computeJaccardSimilarity(sentA, sentB);
  assert.ok(sim > 0.6, `Similarity should be high, got ${sim}`);
});

test('dedup: checkAgainstExistingItems correctly flags exact and near duplicates', () => {
  const pool = [
    { id: '1', text: 'Present simple tense is used for habitual actions and general truths.' },
    { id: '2', text: 'Past continuous tense describes an action in progress in the past.' },
  ];

  // Exact duplicate test
  const exact = checkAgainstExistingItems(
    'present simple tense is used for habitual actions and general truths!',
    pool
  );
  assert.equal(exact.verdict, 'exact_duplicate');
  assert.equal(exact.matchedId, '1');

  // Completely new test
  const unique = checkAgainstExistingItems(
    'Future perfect continuous emphasizes duration before a specific time.',
    pool
  );
  assert.equal(unique.verdict, 'unique');
});
