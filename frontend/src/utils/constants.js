/**
 * Frontend Constants
 * BRIS - Bus Route Information System
 */

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
  },
  ROUTES: {
    LIST: '/routes',
    DETAIL: '/routes/:id',
    CREATE: '/routes',
    UPDATE: '/routes/:id',
    DELETE: '/routes/:id',
  },
  STATIONS: {
    LIST: '/stations',
    DETAIL: '/stations/:id',
    CREATE: '/stations',
    UPDATE: '/stations/:id',
    DELETE: '/stations/:id',
  },
  DISPLAYS: {
    FRONT: '/displays/front',
    REAR: '/displays/rear',
    SIDE: '/displays/side',
    INTERNAL: '/displays/internal',
  },
  SLOGANS: {
    LIST: '/slogans',
    CREATE: '/slogans',
    UPDATE: '/slogans/:id',
    DELETE: '/slogans/:id',
  },
  GROUPS: {
    LIST: '/groups',
    CREATE: '/groups',
    UPDATE: '/groups/:id',
    DELETE: '/groups/:id',
  },
};

// Display Board Types
export const DISPLAY_TYPES = {
  FRONT: 'front',
  REAR: 'rear',
  SIDE: 'side',
  INTERNAL: 'internal',
};

// Font Options
export const FONT_OPTIONS = [
  { value: 0, label: '16x16 Regular' },
  { value: 1, label: '16x16 Bold' },
  { value: 2, label: '8x16 Regular' },
  { value: 3, label: '8x16 Bold' },
  { value: 4, label: '5x7 Regular' },
  { value: 5, label: '5x7 Bold' },
];

// Scroll Speed Options
export const SCROLL_SPEED_OPTIONS = [
  { value: 1, label: 'Slow' },
  { value: 2, label: 'Normal' },
  { value: 3, label: 'Fast' },
  { value: 4, label: 'Very Fast' },
];

// Languages
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'te', name: 'Telugu' },
  { code: 'ta', name: 'Tamil' },
  { code: 'kn', name: 'Kannada' },
  { code: 'ml', name: 'Malayalam' },
  { code: 'mr', name: 'Marathi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'pa', name: 'Punjabi' },
  { code: 'or', name: 'Odia' },
  { code: 'ur', name: 'Urdu' },
  { code: 'asm', name: 'Assamese' },
  { code: 'kok', name: 'Konkani' },
  { code: 'san', name: 'Sanskrit' },
  { code: 'hne', name: 'Chhattisgarhi' },
];

// Language code to full name mapping
export const LANGUAGE_NAMES = {
  en: 'English',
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
  asm: 'Assamese',
  kok: 'Konkani',
  san: 'Sanskrit',
  hne: 'Chhattisgarhi',
};

// Font configuration per language (matches .NET frmFont.cs defaults)
export const LANGUAGE_FONT_CONFIG = {
  telugu: {
    fontName: 'Gautami',
    boldSize: 11,
    regularSize: 10,
    halfBoldSize: 8,
    halfRegularSize: 7,
    heightOffsetBold: -7,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'సవాగతం'
  },
  kannada: {
    fontName: 'Tunga',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -3,
    heightOffsetRegular: -3,
    heightOffsetHalfBold: -3,
    heightOffsetHalfReg: -3,
    sampleText: 'ಸವಾಗತ'
  },
  punjabi: {
    fontName: 'Raavi',
    boldSize: 11,
    regularSize: 10,
    halfBoldSize: 8,
    halfRegularSize: 7,
    heightOffsetBold: -3,
    heightOffsetRegular: -2,
    heightOffsetHalfBold: -3,
    heightOffsetHalfReg: -2,
    sampleText: 'ਸੁਆਗਤ ਹੈ'
  },
  oriya: {
    fontName: 'Kalinga',
    boldSize: 11,
    regularSize: 11,
    halfBoldSize: 8,
    halfRegularSize: 8,
    heightOffsetBold: -3,
    heightOffsetRegular: -3,
    heightOffsetHalfBold: -3,
    heightOffsetHalfReg: -3,
    sampleText: 'ସ୍ୱାଗତ'
  },
  bengali: {
    fontName: 'Vrinda',
    boldSize: 11,
    regularSize: 11,
    halfBoldSize: 8,
    halfRegularSize: 8,
    heightOffsetBold: -1,
    heightOffsetRegular: -1,
    heightOffsetHalfBold: -1,
    heightOffsetHalfReg: -1,
    sampleText: 'স্বাগত'
  },
  tamil: {
    fontName: 'Latha',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -2,
    heightOffsetRegular: -2,
    heightOffsetHalfBold: -2,
    heightOffsetHalfReg: -2,
    sampleText: 'வரவேற்பு'
  },
  malayalam: {
    fontName: 'Microsoft Sans Serif',
    boldSize: 12,
    regularSize: 12,
    halfBoldSize: 8,
    halfRegularSize: 8,
    heightOffsetBold: -3,
    heightOffsetRegular: -3,
    heightOffsetHalfBold: -3,
    heightOffsetHalfReg: -3,
    sampleText: 'Malayalam'
  },
  hindi: {
    fontName: 'Mangal',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -5,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'स्वागत'
  },
  assamese: {
    fontName: 'Vrinda',
    boldSize: 11,
    regularSize: 11,
    halfBoldSize: 8,
    halfRegularSize: 8,
    heightOffsetBold: -1,
    heightOffsetRegular: -1,
    heightOffsetHalfBold: -1,
    heightOffsetHalfReg: -1,
    sampleText: 'স্বাগতম'
  },
  urdu: {
    fontName: 'Mangal',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -5,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'خوش آمدید'
  },
  marathi: {
    fontName: 'Mangal',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -5,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'स्वागत'
  },
  gujarati: {
    fontName: 'Shruti',
    boldSize: 11,
    regularSize: 10,
    halfBoldSize: 8,
    halfRegularSize: 7,
    heightOffsetBold: -1,
    heightOffsetRegular: -1,
    heightOffsetHalfBold: -1,
    heightOffsetHalfReg: -1,
    sampleText: 'સવાગત છે'
  },
  konkani: {
    fontName: 'Mangal',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -5,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'येवकार'
  },
  sanskrit: {
    fontName: 'Mangal',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -5,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'स्वागतम্'
  },
  chhattisgarhi: {
    fontName: 'Kruti Dev 010',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 7,
    halfRegularSize: 7,
    heightOffsetBold: -5,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'स्वागत'
  },
  english: {
    fontName: 'Microsoft Sans Serif',
    boldSize: 10,
    regularSize: 10,
    halfBoldSize: 8,
    halfRegularSize: 8,
    heightOffsetBold: -5,
    heightOffsetRegular: -5,
    heightOffsetHalfBold: -5,
    heightOffsetHalfReg: -5,
    sampleText: 'WELCOME'
  }
};

// Helper to get font config by language code
export const getFontConfigByCode = (code) => {
  const configMap = {
    te: 'telugu', kn: 'kannada', pa: 'punjabi', or: 'oriya',
    bn: 'bengali', ta: 'tamil', ml: 'malayalam', hi: 'hindi',
    asm: 'assamese', ur: 'urdu', mr: 'marathi', gu: 'gujarati',
    kok: 'konkani', san: 'sanskrit', hne: 'chhattisgarhi', en: 'english'
  };
  const key = configMap[code];
  return key ? LANGUAGE_FONT_CONFIG[key] : null;
};

// Helper to get font config by language name (case-insensitive)
export const getFontConfigByLanguage = (languageName) => {
  if (!languageName) return LANGUAGE_FONT_CONFIG.english;
  const key = languageName.toLowerCase().trim();
  // Direct match
  if (LANGUAGE_FONT_CONFIG[key]) return LANGUAGE_FONT_CONFIG[key];
  // Try via code map
  for (const [code, cfgKey] of Object.entries({
    te: 'telugu', kn: 'kannada', pa: 'punjabi', or: 'oriya',
    bn: 'bengali', ta: 'tamil', ml: 'malayalam', hi: 'hindi',
    asm: 'assamese', ur: 'urdu', mr: 'marathi', gu: 'gujarati',
    kok: 'konkani', san: 'sanskrit', hne: 'chhattisgarhi', en: 'english'
  })) {
    if (LANGUAGE_NAMES[code] && LANGUAGE_NAMES[code].toLowerCase() === key) {
      return LANGUAGE_FONT_CONFIG[cfgKey];
    }
  }
  return LANGUAGE_FONT_CONFIG.english;
};

// Windows fonts available for BRIS (matches .NET FontFamily list)
export const FONT_NAMES = [
  'Microsoft Sans Serif',
  'Mangal',
  'Gautami',
  'Tunga',
  'Raavi',
  'Kalinga',
  'Vrinda',
  'Latha',
  'Shruti',
  'Kruti Dev 010',
  'Arial',
  'Times New Roman',
  'Verdana',
  'Tahoma',
  'Courier New',
  'Georgia',
  'Comic Sans MS',
  'Impact',
  'Lucida Console',
  'Palatino Linotype',
  'Book Antiqua',
  'Cambria',
  'Calibri',
  'Consolas',
  'Segoe UI',
];

// Convert language code to full name
export const getLanguageFullName = (code) => {
  if (!code) return '';
  return LANGUAGE_NAMES[code] || code;
};

// Convert language name (or code) to language code
export const getLanguageCodeByName = (nameOrCode) => {
  if (!nameOrCode) return '';
  const lower = nameOrCode.toLowerCase().trim();
  // Direct code match
  if (LANGUAGE_NAMES[lower]) return lower;
  // Name match (case-insensitive)
  for (const [code, name] of Object.entries(LANGUAGE_NAMES)) {
    if (name.toLowerCase() === lower) return code;
  }
  // Also try LANGUAGE_FONT_CONFIG keys (e.g. "hindi" -> "hi")
  const configMap = {
    telugu: 'te', kannada: 'kn', punjabi: 'pa', oriya: 'or',
    bengali: 'bn', tamil: 'ta', malayalam: 'ml', hindi: 'hi',
    assamese: 'asm', urdu: 'ur', marathi: 'mr', gujarati: 'gu',
    konkani: 'kok', sanskrit: 'san', chhattisgarhi: 'hne', english: 'en'
  };
  if (configMap[lower]) return configMap[lower];
  return lower;
};

// Default Values
export const DEFAULTS = {
  PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: ['10', '20', '50', '100'],
  DATE_FORMAT: 'YYYY-MM-DD',
  TIME_FORMAT: 'HH:mm:ss',
  DATETIME_FORMAT: 'YYYY-MM-DD HH:mm:ss',
};

export default {
  API_ENDPOINTS,
  DISPLAY_TYPES,
  FONT_OPTIONS,
  SCROLL_SPEED_OPTIONS,
  LANGUAGES,
  DEFAULTS,
};