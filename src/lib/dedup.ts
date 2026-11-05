/**
 * Deterministic Content Canonicalization, Hashing, and Deduplication Service.
 * Implements exact canonical fingerprinting and token-based near-duplicate detection.
 */

export function canonicalizeText(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '') // remove zero-width spaces
    .replace(/[^\w\s\u0980-\u09FF]/g, ' ') // keep alphanumerics and Bengali Unicode range (\u0980-\u09FF)
    .replace(/\s+/g, ' ') // collapse whitespace
    .trim();
}

/**
 * Computes a deterministic integer hash for canonical strings.
 * Uses 64-bit FNV-1a or polynomial rolling hash for fast deterministic fingerprinting.
 */
export function computeFingerprint(input: string): string {
  const canonical = canonicalizeText(input);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c64e6d;
  for (let i = 0; i < canonical.length; i++) {
    const ch = canonical.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const unsigned = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return unsigned.toString(16).padStart(12, '0');
}

/**
 * Tokenizes text into unique word tokens for Jaccard similarity.
 */
export function extractTokens(text: string): Set<string> {
  const canonical = canonicalizeText(text);
  const words = canonical.split(' ').filter(w => w.length > 1);
  return new Set(words);
}

/**
 * Computes Jaccard Similarity coefficient: |A ∩ B| / |A ∪ B|
 * Returns a score between 0.0 (completely distinct) and 1.0 (identical set of tokens).
 */
export function computeJaccardSimilarity(textA: string, textB: string): number {
  const tokensA = extractTokens(textA);
  const tokensB = extractTokens(textB);

  if (tokensA.size === 0 && tokensB.size === 0) return 1.0;
  if (tokensA.size === 0 || tokensB.size === 0) return 0.0;

  let intersectionCount = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) {
      intersectionCount++;
    }
  }

  const unionSize = tokensA.size + tokensB.size - intersectionCount;
  return unionSize > 0 ? Number((intersectionCount / unionSize).toFixed(4)) : 0;
}

export interface DuplicateCheckResult {
  isExactDuplicate: boolean;
  isNearDuplicate: boolean;
  similarityScore: number;
  matchedId?: string;
  matchedText?: string;
  verdict: 'unique' | 'exact_duplicate' | 'near_duplicate_review';
}

export function checkAgainstExistingItems(
  newText: string,
  existingItems: { id: string; text: string; fingerprint?: string }[],
  nearDuplicateThreshold: number = 0.82
): DuplicateCheckResult {
  const newFingerprint = computeFingerprint(newText);

  // 1. Check exact fingerprint match
  for (const item of existingItems) {
    const itemFingerprint = item.fingerprint || computeFingerprint(item.text);
    if (itemFingerprint === newFingerprint) {
      return {
        isExactDuplicate: true,
        isNearDuplicate: true,
        similarityScore: 1.0,
        matchedId: item.id,
        matchedText: item.text,
        verdict: 'exact_duplicate',
      };
    }
  }

  // 2. Check near duplicate match via token similarity
  let highestSim = 0;
  let matchedItem: { id: string; text: string } | undefined;

  for (const item of existingItems) {
    const sim = computeJaccardSimilarity(newText, item.text);
    if (sim > highestSim) {
      highestSim = sim;
      matchedItem = item;
    }
  }

  if (highestSim >= nearDuplicateThreshold && matchedItem) {
    return {
      isExactDuplicate: false,
      isNearDuplicate: true,
      similarityScore: highestSim,
      matchedId: matchedItem.id,
      matchedText: matchedItem.text,
      verdict: 'near_duplicate_review',
    };
  }

  return {
    isExactDuplicate: false,
    isNearDuplicate: false,
    similarityScore: highestSim,
    verdict: 'unique',
  };
}
