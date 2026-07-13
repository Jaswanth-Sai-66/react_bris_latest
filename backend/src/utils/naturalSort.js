/**
 * Natural / Logical sort utility (Node.js ESM)
 * Full port of Nividh_sw/StringLogicalComparer.cs + NumericComparer.cs + NaturalComparer.cs
 *
 * Supports:
 *   - Natural numeric ordering ("Route 2" < "Route 10")
 *   - Leading-zero handling ("Route 02" < "Route 2")
 *   - Special-char priority (special chars before alphanumeric)
 *   - Letter vs non-letter ordering
 *   - Case-insensitive letter comparison
 *
 * Usage:
 *   import { naturalCompare, naturalSort, logicalCompare } from '../utils/naturalSort.js';
 */

const cache = new Map();

/* ------------------------------------------------------------------ */
/*  StringLogicalComparer port (character-by-character comparison)     */
/* ------------------------------------------------------------------ */

/**
 * Compare two strings using the full StringLogicalComparer algorithm.
 * Returns negative if s1 < s2, positive if s1 > s2, 0 if equal.
 */
export function logicalCompare(s1, s2) {
  // Null / empty handling
  if (s1 === null && s2 === null) return 0;
  if (s1 === null) return -1;
  if (s2 === null) return 1;

  if (s1 === '' && s2 === '') return 0;
  if (s1 === '') return -1;
  if (s2 === '') return -1;

  // Special-case: alphanumeric-first vs special-char-first
  const sp1 = isLetterOrDigit(s1, 0);
  const sp2 = isLetterOrDigit(s2, 0);
  if (sp1 && !sp2) return 1;
  if (!sp1 && sp2) return -1;

  let i1 = 0, i2 = 0;

  while (true) {
    const c1 = isDigit(s1, i1);
    const c2 = isDigit(s2, i2);

    if (!c1 && !c2) {
      // Both non-digits
      const letter1 = isLetter(s1, i1);
      const letter2 = isLetter(s2, i2);

      if (letter1 && letter2) {
        // Case-insensitive letter comparison
        const ch1 = s1[i1].toLowerCase();
        const ch2 = s2[i2].toLowerCase();
        if (ch1 < ch2) return -1;
        if (ch1 > ch2) return 1;
      } else if (!letter1 && !letter2) {
        // Both non-letters (digits, symbols, etc.)
        if (s1[i1] < s2[i2]) return -1;
        if (s1[i1] > s2[i2]) return 1;
      } else if (!letter1 && letter2) {
        return -1;
      } else if (letter1 && !letter2) {
        return 1;
      }
    } else if (c1 && c2) {
      // Both digits — compare numeric chunks with leading-zero handling
      const result = compareNum(s1, i1, s2, i2);
      if (result.r !== 0) return result.r;
      i1 = result.end1;
      i2 = result.end2;
    } else if (c1) {
      return -1;
    } else {
      return 1;
    }

    i1++;
    i2++;

    if (i1 >= s1.length && i2 >= s2.length) return 0;
    if (i1 >= s1.length) return -1;
    if (i2 >= s2.length) return -1;
  }
}

/**
 * Compare numeric chunks starting at positions i1/i2.
 * Handles leading zeros: "002" and "02" both equal "2".
 * If significant parts equal, fewer leading zeros sorts smaller.
 */
function compareNum(s1, i1, s2, i2) {
  let nzStart1 = i1, nzStart2 = i2;
  let end1 = scanNumEnd(s1, i1);
  let end2 = scanNumEnd(s2, i2);

  // Find first non-zero digit
  for (let j = i1; j < end1; j++) {
    if (s1[j] !== '0') { nzStart1 = j; break; }
    nzStart1 = j + 1;
  }
  for (let j = i2; j < end2; j++) {
    if (s2[j] !== '0') { nzStart2 = j; break; }
    nzStart2 = j + 1;
  }

  const nzLen1 = end1 - nzStart1;
  const nzLen2 = end2 - nzStart2;

  // Longer significant part → larger number
  if (nzLen1 < nzLen2) return { r: -1, end1, end2 };
  if (nzLen1 > nzLen2) return { r: 1, end1, end2 };

  // Same significant length — digit-by-digit
  for (let j1 = nzStart1, j2 = nzStart2; j1 < end1; j1++, j2++) {
    if (s1[j1] < s2[j2]) return { r: -1, end1, end2 };
    if (s1[j1] > s2[j2]) return { r: 1, end1, end2 };
  }

  // Significant parts equal — compare total length (leading zeros)
  // More leading zeros = smaller
  const len1 = end1 - i1;
  const len2 = end2 - i2;
  if (len1 === len2) return { r: 0, end1, end2 };
  if (len1 > len2) return { r: -1, end1, end2 }; // more leading zeros
  return { r: 1, end1, end2 };
}

/**
 * Scan forward from start to find end of digit run.
 */
function scanNumEnd(s, start) {
  let end = start;
  while (end < s.length && isDigit(s, end)) end++;
  return end;
}

/* ------------------------------------------------------------------ */
/*  Helper predicates                                                  */
/* ------------------------------------------------------------------ */

function isDigit(s, idx) {
  if (idx >= s.length) return false;
  const code = s.charCodeAt(idx);
  return code >= 48 && code <= 57; // '0'..'9'
}

function isLetter(s, idx) {
  if (idx >= s.length) return false;
  return /[a-zA-Z]/.test(s[idx]);
}

function isLetterOrDigit(s, idx) {
  return isLetter(s, idx) || isDigit(s, idx);
}

/* ------------------------------------------------------------------ */
/*  Backward-compatible API (regex-based natural sort)                 */
/* ------------------------------------------------------------------ */

function splitNatural(str) {
  if (cache.has(str)) return cache.get(str);
  const segments = str.replace(/ /g, '').split(/([0-9]+)/);
  cache.set(str, segments);
  return segments;
}

function partCompare(left, right) {
  const x = parseInt(left, 10);
  const y = parseInt(right, 10);

  if (!Number.isNaN(x) && !Number.isNaN(y)) {
    return x < y ? -1 : x > y ? 1 : 0;
  }
  if (left.toUpperCase() < right.toUpperCase()) return -1;
  if (left.toUpperCase() > right.toUpperCase()) return 1;
  return 0;
}

/**
 * Natural compare function (compatible with Array.prototype.sort)
 * Uses the full StringLogicalComparer algorithm.
 */
export function naturalCompare(x, y) {
  return logicalCompare(x, y);
}

/**
 * Return a new array sorted with natural/logical ordering.
 * Accepts accessor function to extract sort key.
 */
export function naturalSort(arr, accessor) {
  const sorted = Array.from(arr);
  sorted.sort((a, b) => {
    const keyA = accessor ? accessor(a) : a;
    const keyB = accessor ? accessor(b) : b;
    return logicalCompare(String(keyA), String(keyB));
  });
  return sorted;
}

/**
 * Clear the internal segment cache
 */
export function clearNaturalSortCache() {
  cache.clear();
}