import { useState, useEffect, useCallback, useRef } from 'react';
import { translateApi } from '../services/api';

/**
 * useTranslation hook
 * Provides auto-translation for station names with debounce and manual override protection
 */
export function useTranslation() {
  const [translations, setTranslations] = useState({
    english: '',
    hindi: '',
    telugu: '',
  });

  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState(null);

  // Manual override flags - once set, auto-translation will not overwrite
  const [isHindiEdited, setIsHindiEdited] = useState(false);
  const [isTeluguEdited, setIsTeluguEdited] = useState(false);

  // Debounce timer ref
  const debounceTimerRef = useRef(null);

  // Reset all state (use when opening form for new/edit)
  const reset = useCallback(() => {
    setTranslations({ english: '', hindi: '', telugu: '' });
    setIsTranslating(false);
    setError(null);
    setIsHindiEdited(false);
    setIsTeluguEdited(false);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  // Auto-translate when English text changes
  const translate = useCallback(async (englishText) => {
    if (!englishText || englishText.trim().length === 0) {
      setTranslations({ english: '', hindi: '', telugu: '' });
      return;
    }

    // Skip if already translating
    if (isTranslating) return;

    setIsTranslating(true);
    setError(null);

    try {
      const response = await translateApi.translate(englishText);

      if (response.data?.success) {
        const { hindi, telugu } = response.data.data;

        setTranslations((prev) => ({
          english: englishText,
          hindi: isHindiEdited ? prev.hindi : hindi,
          telugu: isTeluguEdited ? prev.telugu : telugu,
        }));
      }
    } catch (err) {
      console.error('Translation error:', err);
      setError('Translation failed. Showing original text.');
      // Fallback to original text
      setTranslations({
        english: englishText,
        hindi: englishText,
        telugu: englishText,
      });
    } finally {
      setIsTranslating(false);
    }
  }, [isTranslating, isHindiEdited, isTeluguEdited]);

  // Debounced translate (300ms)
  const debouncedTranslate = useCallback((englishText) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      translate(englishText);
    }, 300);
  }, [translate]);

  // Mark Hindi as manually edited (prevents auto-overwrite)
  const handleHindiChange = useCallback((value) => {
    setIsHindiEdited(true);
    setTranslations((prev) => ({ ...prev, hindi: value }));
  }, []);

  // Mark Telugu as manually edited (prevents auto-overwrite)
  const handleTeluguChange = useCallback((value) => {
    setIsTeluguEdited(true);
    setTranslations((prev) => ({ ...prev, telugu: value }));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    translations,
    isTranslating,
    error,
    isHindiEdited,
    isTeluguEdited,
    debouncedTranslate,
    handleHindiChange,
    handleTeluguChange,
    reset,
  };
}

export default useTranslation;