import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateNextReview, isItemDue } from './srs';

test('SRS: first successful review sets interval to 1 day', () => {
  const result = calculateNextReview({
    quality: 4,
    repetitionCount: 0,
    easeFactor: 2.5,
    intervalDays: 0,
  });

  assert.equal(result.repetitionCount, 1);
  assert.equal(result.intervalDays, 1);
  assert.equal(result.isLapse, false);
});

test('SRS: second successful review sets interval to 6 days', () => {
  const result = calculateNextReview({
    quality: 5,
    repetitionCount: 1,
    easeFactor: 2.5,
    intervalDays: 1,
  });

  assert.equal(result.repetitionCount, 2);
  assert.equal(result.intervalDays, 6);
  assert.equal(result.isLapse, false);
});

test('SRS: failed review resets repetitions and flags lapse', () => {
  const result = calculateNextReview({
    quality: 2,
    repetitionCount: 4,
    easeFactor: 2.6,
    intervalDays: 15,
  });

  assert.equal(result.repetitionCount, 0);
  assert.equal(result.intervalDays, 1);
  assert.equal(result.isLapse, true);
});

test('SRS: ease factor never drops below 1.3', () => {
  const result = calculateNextReview({
    quality: 0,
    repetitionCount: 0,
    easeFactor: 1.3,
    intervalDays: 1,
  });

  assert.ok(result.easeFactor >= 1.3);
});

test('SRS: isItemDue returns true for past or current dates', () => {
  const now = new Date();
  const past = new Date(now.getTime() - 3600 * 1000).toISOString();
  const future = new Date(now.getTime() + 86400 * 1000).toISOString();

  assert.equal(isItemDue(past, now), true);
  assert.equal(isItemDue(future, now), false);
});
