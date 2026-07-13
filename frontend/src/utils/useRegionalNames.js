import { useState, useEffect } from 'react';
import { settingsApi } from '../services/api';

const LANGUAGE_NAMES = {
  hi: 'Hindi',
  te: 'Telugu',
  ta: 'Tamil',
  kn: 'Kannada',
  ml: 'Malayalam',
  mr: 'Marathi',
  bn: 'Bengali',
  gu: 'Gujarati',
  pa: 'Punjabi',
  or: 'Odia',
  ur: 'Urdu',
  en: 'English',
};

function getLanguageFullName(code) {
  if (!code) return 'Regional';
  return LANGUAGE_NAMES[code] || code;
}

export function useRegionalNames() {
  const [regionalSettings, setRegionalSettings] = useState({
    regional1Name: 'Regional 1',
    regional2Name: 'Regional 2',
  });

  useEffect(() => {
    const fetchRegionalSettings = async () => {
      try {
        const response = await settingsApi.get();
        if (response.data.success && response.data.data) {
          const { regional1Name, regional2Name } = response.data.data;
          setRegionalSettings({
            regional1Name: getLanguageFullName(regional1Name) || 'Regional 1',
            regional2Name: getLanguageFullName(regional2Name) || 'Regional 2',
          });
        }
      } catch (error) {
        console.error('Error fetching regional settings:', error);
      }
    };

    fetchRegionalSettings();
  }, []);

  return regionalSettings;
}