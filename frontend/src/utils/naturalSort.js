/**
 * Natural sort utility - ports Nividh_sw/NaturalComparer.cs and
 * Nividh_sw/StringLogicalComparer.cs to JavaScript.
 *
 * **naturalCompare / naturalSort**  → segment-based natural sort
 *   e.g. ["Route 10", "Route 2", "Route 1"] → ["Route 1", "Route 2", "Route 10"]
 *
 * **stringLogicalCompare** → character-by-character logical sort
 *   with leading-zero awareness (e.g. "file001" vs "file01")
 *   e.g. ["file10", "file2", "file01"] → ["file01", "file2", "file10"]
 *
 * Usage:
 *   import { naturalCompare, naturalSort, stringLogicalCompare, stringLogicalSort } from '@/utils/naturalSort';
 *
 *   const sorted = naturalSort(items);                       // returns new sorted array
 *   const cmp    = naturalCompare('file2', 'file10');        // returns -1
 *   const cmp2   = stringLogicalCompare('file002', 'file10'); // handles leading zeros
 */

/** @type {Map<string, string[]>} */
const cache = new Map();

/**
 * Split a string into alternating text / number segments.
 * Spaces are stripped before splitting (matches .NET behaviour).
 * Results are cached to avoid repeated regex work.
 */
function splitNatural(str) {
  if (cache.has(str)) return cache.get(str);

  const segments = str.replace(/ /g, '').split(/([0-9]+)/);
  cache.set(str, segments);
  return segments;
}

/**
 * Compare two individual segments.
 * If both parse as integers they are compared numerically,
 * otherwise a case-insensitive string comparison is used.
 */
function partCompare(left, right) {
  const x = parseInt(left, 10);
  const y = parseInt(right, 10);

  if (!Number.isNaN(x) && !Number.isNaN(y)) {
    return x < y ? -1 : x > y ? 1 : 0;
  }

  const lu = left.toUpperCase();
  const ru = right.toUpperCase();
  if (lu < ru) return -1;
  if (lu > ru) return 1;
  return 0;
}

// ─── StringLogicalComparer helpers (ports NumericComparer + StringLogicalComparer) ───

function isDigitChar(str, idx) {
  if (idx < 0 || idx >= str.length) return false;
  return /\d/.test(str[idx]);
}

function isLetterChar(str, idx) {
  if (idx < 0 || idx >= str.length) return false;
  return /[a-zA-Z]/.test(str[idx]);
}

function isLetterOrDigitChar(str, idx) {
  return isLetterChar(str, idx) || isDigitChar(str, idx);
}

/**
 * Scan forward through digits to find end-of-number and the
 * start of the non-zero portion (skipping leading zeros).
 * Ports .NET StringLogicalComparer.ScanNumEnd().
 */
function scanNumEnd(str, start) {
  let nzStart = start;
  let end = start;
  let countZeros = true;

  while (isDigitChar(str, end)) {
    if (countZeros && str[end] === '0') {
      nzStart++;
    } else {
      countZeros = false;
    }
    end++;
    if (end >= str.length) break;
  }

  return { end, nzStart };
}

/**
 * Compare two numeric regions character-by-character with
 * leading-zero awareness. Ports .NET StringLogicalComparer.CompareNum().
 */
function compareNumLogical(s1, i1Ref, s2, i2Ref) {
  const start1 = i1Ref.v;
  const start2 = i2Ref.v;

  const end1 = scanNumEnd(s1, start1);
  const end2 = scanNumEnd(s2, start2);

  i1Ref.v = end1.end - 1;
  i2Ref.v = end2.end - 1;

  const nzLength1 = end1.end - end1.nzStart;
  const nzLength2 = end2.end - end2.nzStart;

  if (nzLength1 < nzLength2) return -1;
  if (nzLength1 > nzLength2) return 1;

  // NZ-lengths equal — compare significant digits char-by-char
  for (let j1 = end1.nzStart, j2 = end2.nzStart; j1 <= i1Ref.v; j1++, j2++) {
    const code1 = s1.charCodeAt(j1);
    const code2 = s2.charCodeAt(j2);
    if (code1 !== code2) return code1 < code2 ? -1 : 1;
  }

  // Significant digits equal — fewer leading zeros sorts later
  const length1 = end1.end - start1;
  const length2 = end2.end - start2;
  if (length1 === length2) return 0;
  if (length1 > length2) return -1;
  return 1;
}

/**
 * Character-by-character logical compare.
 * Ports .NET StringLogicalComparer.Compare() / NumericComparer.Compare().
 *
 * Key behaviours:
 *   - Leading-zero aware number comparison ("file001" < "file01")
 *   - Digits sort before non-digit chars at same position
 *   - Letters sort before non-letter chars at same position
 *   - Case-insensitive letter comparison
 *   - Alphanumeric-first-char sorts before special-first-char
 */
export function stringLogicalCompare(s1, s2) {
  if (s1 == null && s2 == null) return 0;
  if (s1 == null) return -1;
  if (s2 == null) return 1;

  if (s1 === '' && s2 === '') return 0;
  if (s1 === '') return -1;
  if (s2 === '') return -1;

  // Alphanumeric first-char sorts before special first-char
  const sp1 = isLetterOrDigitChar(s1, 0);
  const sp2 = isLetterOrDigitChar(s2, 0);
  if (sp1 && !sp2) return 1;
  if (!sp1 && sp2) return -1;

  let i1 = 0, i2 = 0;

  while (true) {
    const d1 = isDigitChar(s1, i1);
    const d2 = isDigitChar(s2, i2);

    if (!d1 && !d2) {
      const l1 = isLetterChar(s1, i1);
      const l2 = isLetterChar(s2, i2);

      if (l1 && l2) {
        const lo1 = s1[i1].toLowerCase();
        const lo2 = s2[i2].toLowerCase();
        if (lo1 < lo2) return -1;
        if (lo1 > lo2) return 1;
      } else if (!l1 && !l2) {
        const c1 = s1.charCodeAt(i1);
        const c2 = s2.charCodeAt(i2);
        if (c1 !== c2) return c1 < c2 ? -1 : 1;
      } else if (!l1 && l2) {
        return -1;
      } else {
        return 1;
      }
    } else if (d1 && d2) {
      const ri1 = { v: i1 };
      const ri2 = { v: i2 };
      const r = compareNumLogical(s1, ri1, s2, ri2);
      if (r !== 0) return r;
    } else if (d1) {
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
 * Return a new array sorted with stringLogicalCompare ordering.
 * Same API as naturalSort but uses character-by-character logical sort.
 */
export function stringLogicalSort(arr, accessor) {
  const sorted = Array.from(arr);
  sorted.sort((a, b) => {
    const keyA = accessor ? accessor(a) : a;
    const keyB = accessor ? accessor(b) : b;
    return stringLogicalCompare(String(keyA), String(keyB));
  });
  return sorted;
}

/**
 * Natural compare function (compatible with Array.prototype.sort).
 * Returns -1, 0, or 1.
 */
export function naturalCompare(x, y) {
  if (x === y) return 0;

  const xSegs = splitNatural(x);
  const ySegs = splitNatural(y);

  const len = Math.min(xSegs.length, ySegs.length);
  for (let i = 0; i < len; i++) {
    if (xSegs[i].toUpperCase() !== ySegs[i].toUpperCase()) {
      return partCompare(xSegs[i], ySegs[i]);
    }
  }

  if (xSegs.length > ySegs.length) return 1;
  if (xSegs.length < ySegs.length) return -1;
  return 0;
}

/**
 * Return a new array sorted with natural ordering.
 * Accepts a plain array of strings, or an accessor function to
 * extract the sort key from each element.
 *
 * Examples:
 *   naturalSort(['r10', 'r2', 'r1'])
 *   naturalSort(items, item => item.routeName)
 */
export function naturalSort(arr, accessor) {
  const sorted = Array.from(arr);
  sorted.sort((a, b) => {
    const keyA = accessor ? accessor(a) : a;
    const keyB = accessor ? accessor(b) : b;
    return naturalCompare(String(keyA), String(keyB));
  });
  return sorted;
}

/**
 * Clear the internal segment cache (useful for testing or memory control).
 */
export function clearNaturalSortCache() {
  cache.clear();
}
