/**
 * Translation Service
 * Handles multilingual translation via self-hosted LibreTranslate
 * Includes in-memory caching and smart proper noun detection
 */

import { logger } from '../utils/logger.js';

// ============================================
// IN-MEMORY CACHE (Redis-ready structure)
// ============================================
const translationCache = new Map();
const MAX_CACHE_SIZE = 10000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

class CacheEntry {
  constructor(data, timestamp) {
    this.data = data;
    this.timestamp = timestamp || Date.now();
  }

  isExpired() {
    return Date.now() - this.timestamp > CACHE_TTL_MS;
  }
}

function getCacheKey(text) {
  return `translation:${text.toLowerCase().trim()}`;
}

function getCached(text) {
  const key = getCacheKey(text);
  const entry = translationCache.get(key);
  if (entry && !entry.isExpired()) {
    logger.debug('Translation cache hit', { text });
    return entry.data;
  }
  if (entry && entry.isExpired()) {
    translationCache.delete(key);
  }
  return null;
}

function setCache(text, data) {
  const key = getCacheKey(text);
  if (translationCache.size >= MAX_CACHE_SIZE) {
    // Evict oldest entry
    const oldestKey = translationCache.keys().next().value;
    translationCache.delete(oldestKey);
  }
  translationCache.set(key, new CacheEntry(data));
  logger.debug('Translation cached', { text, cacheSize: translationCache.size });
}

// ============================================
// SMART PROPER NOUN DETECTION
// ============================================

// Common Indian place name suffixes/patterns to preserve
const PLACE_PATTERNS = [
  /\b(?:pur|pura|pally|palle|pet|pete|nagar|nagara|abad|ghat|gutta|gudam|bandh|bridge|x\s*roads|xroads)\b/i,
  /\b(?:RTC|BSN|ITS|TSRTC|Metro|Station|Depot)\b/i,
  /\b(?:North|South|East|West|Central)\s+(?:Gate|End|Side)\b/i,
];

// Common transport-related terms that shouldn't be translated
const TRANSPORT_TERMS = [
  'RTC', 'ITS', 'BSN', 'Metro', 'Depot', 'X Roads', 'Xroads',
  'Bypass', 'Flyover', 'Underbridge', 'Overbridge',
];

/**
 * Check if text contains proper nouns/place names that should NOT be translated
 */
function isProperNoun(text) {
  const trimmed = text.trim();

  // Empty or very short text
  if (trimmed.length < 2) return true;

  // Check if it's primarily a place name pattern
  for (const pattern of PLACE_PATTERNS) {
    if (pattern.test(trimmed)) return true;
  }

  // Check for transport terms
  for (const term of TRANSPORT_TERMS) {
    if (trimmed.includes(term)) return true;
  }

  // All caps or single word capitalized names are likely proper nouns
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 1) return true;

  // Single words that start with uppercase (likely place names)
  if (!trimmed.includes(' ') && /^[A-Z][a-zA-Z]+$/.test(trimmed)) return true;

  return false;
}

/**
 * Split text into translatable and non-translatable parts
 * Returns { shouldTranslate: boolean, reason: string }
 */
function shouldTranslate(text) {
  const trimmed = text.trim();
  if (!trimmed) return { shouldTranslate: false, reason: 'empty' };
  if (isProperNoun(trimmed)) {
    return { shouldTranslate: false, reason: 'proper_noun' };
  }
  return { shouldTranslate: true, reason: 'safe' };
}

// ============================================
// LIBRETRANSLATE CLIENT
// ============================================

const LIBRETRANSLATE_URL = process.env.LIBRETRANSLATE_URL || 'http://localhost:5000';

async function translateWithLibreTranslate(text, sourceLang, targetLang) {
  try {
    const response = await fetch(`${LIBRETRANSLATE_URL}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: text,
        source: sourceLang || 'auto',
        target: targetLang,
      }),
      timeout: 5000,
    });

    if (!response.ok) {
      throw new Error(`LibreTranslate error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.translatedText || text;
  } catch (error) {
    logger.error('LibreTranslate request failed', {
      text,
      targetLang,
      error: error.message,
    });
    throw error;
  }
}

// ============================================
// MAIN TRANSLATE FUNCTION
// ============================================

/**
 * Translate text to Hindi and Telugu
 * @param {string} text - English text to translate
 * @returns {object} { english, hindi, telugu, cached: boolean }
 */
export async function translateText(text) {
  const trimmed = text?.trim();

  if (!trimmed) {
    return {
      english: '',
      hindi: '',
      telugu: '',
      cached: false,
    };
  }

  // Check cache first
  const cached = getCached(trimmed);
  if (cached) {
    return { ...cached, cached: true };
  }

  // Check if text should be translated
  const translationCheck = shouldTranslate(trimmed);
  if (!translationCheck.shouldTranslate) {
    logger.info('Skipping translation', {
      text: trimmed,
      reason: translationCheck.reason,
    });

    // For proper nouns, return original text as fallback
    const result = {
      english: trimmed,
      hindi: trimmed,
      telugu: trimmed,
      cached: false,
    };
    setCache(trimmed, result);
    return result;
  }

  // Translate to Hindi and Telugu in parallel
  let hindi = trimmed;
  let telugu = trimmed;

  try {
    [hindi, telugu] = await Promise.all([
      translateWithLibreTranslate(trimmed, 'en', 'hi').catch(() => trimmed),
      translateWithLibreTranslate(trimmed, 'en', 'te').catch(() => trimmed),
    ]);
  } catch (error) {
    logger.error('Translation failed, using original text', {
      text: trimmed,
      error: error.message,
    });
  }

  const result = {
    english: trimmed,
    hindi,
    telugu,
    cached: false,
  };

  setCache(trimmed, result);
  logger.info('Translation completed', { text: trimmed, hindi, telugu });

  return result;
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  let hits = 0;
  let misses = 0;
  translationCache.forEach((entry) => {
    if (entry.isExpired()) misses++;
    else hits++;
  });

  return {
    size: translationCache.size,
    maxSize: MAX_CACHE_SIZE,
    validEntries: hits,
    expiredEntries: misses,
  };
}

/**
 * Clear translation cache
 */
export function clearCache() {
  translationCache.clear();
  logger.info('Translation cache cleared');
}

export default {
  translateText,
  getCacheStats,
  clearCache,
  shouldTranslate,
  isProperNoun,
};
