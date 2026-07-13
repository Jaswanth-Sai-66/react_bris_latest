import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

/**
 * useTranslation hook
 * Provides debounced auto-translation with manual override protection
 *
 * @param {object} options
 * @param {number} options.debounceMs - Debounce delay in milliseconds (default: 400)
 * @param {boolean} options.enabled - Whether auto-translation is enabled (default: true)
 * @returns {object} Translation state and methods
 */
export function useTranslation({ debounceMs = 400, enabled = true } = {}) {
  const [hindi, setHindi] = useState('');
  const [telugu, setTelugu] = useState('');
  const [isHindiEdited, setIsHindiEdited] = useState(false);
  const [isTeluguEdited, setIsTeluguEdited] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState(null);

  const debounceTimerRef = useRef(null);
  const lastEnglishRef = useRef('');

  /**
   * Call this when user manually edits Hindi field
   */
  const onHindiChange = useCallback((value) => {
    setHindi(value);
    setIsHindiEdited(true);
  }, []);

  /**
   * Call this when user manually edits Telugu field
   */
  const onTeluguChange = useCallback((value) => {
    setTelugu(value);
    setIsTeluguEdited(true);
  }, []);

  /**
   * Reset manual edit flags (call when opening modal for new station or switching records)
   */
  const resetFlags = useCallback(() => {
    setIsHindiEdited(false);
    setIsTeluguEdited(false);
  }, []);

  /**
   * Set initial values (when editing existing station)
   */
  const setInitialValues = useCallback((english, hindiVal, teluguVal) => {
    setHindi(hindiVal || '');
    setTelugu(teluguVal || '');
    lastEnglishRef.current = english;
    // Don't set edit flags here - auto-translate should run
  }, []);

  /**
   * Perform translation (debounced)
   * Called when English text changes
   */
  const autoTranslate = useCallback(async (englishText) => {
    if (!enabled || !englishText || englishText.trim().length < 2) {
      if (!englishText) {
        if (!isHindiEdited) setHindi('');
        if (!isTeluguEdited) setTelugu('');
      }
      return;
    }

    // Skip if same text as before
    if (englishText === lastEnglishRef.current) return;
    lastEnglishRef.current = englishText;

    setTranslating(true);
    setError(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/translate`, {
        text: englishText,
      });

      if (response.data.success) {
        const { hindi: h, telugu: t } = response.data.data;

        // Only update if user hasn't manually edited that field
        if (!isHindiEdited) setHindi(h);
        if (!isTeluguEdited) setTelugu(t);
      }
    } catch (err) {
      console.error('Translation error:', err);
      setError(err.response?.data?.error?.message || 'Translation failed');
    } finally {
      setTranslating(false);
    }
  }, [enabled, isHindiEdited, isTeluguEdited]);

  /**
   * Debounced English field change handler
   * Call this when StationName field changes
   */
  const onEnglishChange = useCallback((value) => {
    // Clear previous timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Clear translations immediately if field is cleared
    if (!value || value.trim().length === 0) {
      lastEnglishRef.current = '';
      if (!isHindiEdited) setHindi('');
      if (!isTeluguEdited) setTelugu('');
      return;
    }

    // Debounce the translation call
    debounceTimerRef.current = setTimeout(() => {
      autoTranslate(value);
    }, debounceMs);
  }, [autoTranslate, debounceMs, isHindiEdited, isTeluguEdited]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    hindi,
    telugu,
    isHindiEdited,
    isTeluguEdited,
    translating,
    error,
    onEnglishChange,
    onHindiChange,
    onTeluguChange,
    resetFlags,
    setInitialValues,
  };
}

export default useTranslation;
