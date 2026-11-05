/**
 * Spaced Repetition System (SRS) using a simplified, deterministic SM-2 algorithm.
 * Quality scores range from 0 to 5:
 * 5 - Perfect response without hesitation
 * 4 - Correct response after a hesitation
 * 3 - Correct response with serious difficulty
 * 2 - Incorrect response, but seemed easy to recall
 * 1 - Incorrect response, remembered the right answer
 * 0 - Complete blackout
 */

export interface SrsCalculationInput {
  quality: number; // 0 to 5
  repetitionCount: number;
  easeFactor: number; // minimum 1.3, standard starting 2.5
  intervalDays: number;
}

export interface SrsCalculationResult {
  repetitionCount: number;
  easeFactor: number;
  intervalDays: number;
  nextDueDate: Date;
  isLapse: boolean;
}

export function calculateNextReview(
  input: SrsCalculationInput,
  currentDate: Date = new Date()
): SrsCalculationResult {
  const { quality, repetitionCount, intervalDays } = input;
  const currentEase = Math.max(1.3, input.easeFactor || 2.5);

  let newRepetitions = repetitionCount;
  let newInterval = intervalDays;
  let isLapse = false;

  if (quality >= 3) {
    // Correct response
    if (newRepetitions === 0) {
      newInterval = 1;
    } else if (newRepetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(intervalDays * currentEase);
    }
    newRepetitions += 1;
  } else {
    // Incorrect response (lapse)
    newRepetitions = 0;
    newInterval = 1;
    isLapse = true;
  }

  // Update Ease Factor (SM-2 formula)
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const newEase = Math.max(
    1.3,
    currentEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  const nextDueDate = new Date(currentDate.getTime() + newInterval * 24 * 60 * 60 * 1000);

  return {
    repetitionCount: newRepetitions,
    easeFactor: Number(newEase.toFixed(3)),
    intervalDays: newInterval,
    nextDueDate,
    isLapse,
  };
}

export function isItemDue(dueDateIso: string, referenceDate: Date = new Date()): boolean {
  if (!dueDateIso) return true;
  const due = new Date(dueDateIso);
  return due.getTime() <= referenceDate.getTime();
}
