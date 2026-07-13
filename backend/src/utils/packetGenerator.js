/**
 * Packet Generator Utility
 * Generates binary packets for BRIS display board communication
 * Protocol: FDB (Front), SDB (Side), RDB (Rear), IDS (Internal Slogan), CUR (Current Stop)
 * Based on .NET BRIS implementation (frmRouteConfig.cs, clsDefines.cs)
 */

import { getCharBitmap } from './fontBitmaps.js';

// Optional: canvas package for regional language bitmap generation
// Install with: npm install canvas
let createCanvas = null;
try {
  const { createCanvas: canvas } = await import('canvas');
  createCanvas = canvas;
} catch {
  // canvas not installed, regional bitmap generation will be skipped
}

// ============================================
// FONT CONFIGURATION (matches .NET font_names[language_no] structure)
// ============================================

/**
 * Default font configuration per language channel.
 * Index 0 = English (unused - English uses ASCII font table), 1 = Reg1, 2 = Reg2.
 * Matches .NET font_names[language_no] structure from frmBusProject.cs.
 */
export const defaultFontNames = [
  null, // Index 0 unused
  { // Index 1 = Regional Language 1 (default: Hindi/Devanagari)
    // Matches C# FontNames[1]: FullBold=Mangal,12,0  FullReg=Garamond,12,0  HalfBold=Garamond,8,0  HalfReg=Garamond,8,0
    full_reg_font: 'Garamond', full_reg_size: 12, full_reg_height: 0,
    full_bold_font: 'Mangal', full_bold_size: 12, full_bold_height: 0,
    half_reg_font: 'Garamond', half_reg_size: 8, half_reg_height: 0,
    half_bold_font: 'Garamond', half_bold_size: 8, half_bold_height: 0,
  },
  { // Index 2 = Regional Language 2 (default: Telugu)
    // Matches C# FontNames[2]: FullBold=Mangal,10,-5  FullReg=Mangal,10,-5  HalfBold=Gautami,11,-7  HalfReg=Gautami,10,-5
    full_reg_font: 'Mangal', full_reg_size: 10, full_reg_height: -5,
    full_bold_font: 'Mangal', full_bold_size: 10, full_bold_height: -5,
    half_reg_font: 'Gautami', half_reg_size: 10, half_reg_height: -5,
    half_bold_font: 'Gautami', half_bold_size: 11, half_bold_height: -7,
  },
];

/**
 * Per-language font defaults matching .NET frmFont.cs language selection logic.
 * Each language has: boldFont, boldSize, boldHeight, regFont, regSize, regHeight
 * Used to resolve font config when language changes (cmbReg1_SelectedIndexChanged / cmbReg2_SelectedIndexChanged)
 */
const LANGUAGE_FONT_DEFAULTS = {
  telugu: {
    boldFont: 'Gautami', boldSize: 11, boldHeight: -7,
    regFont: 'Gautami', regSize: 10, regHeight: -5,
  },
  kannada: {
    boldFont: 'Tunga', boldSize: 10, boldHeight: -3,
    regFont: 'Tunga', regSize: 10, regHeight: -3,
  },
  punjabi: {
    boldFont: 'Raavi', boldSize: 11, boldHeight: -3,
    regFont: 'Raavi', regSize: 10, regHeight: -2,
  },
  oriya: {
    boldFont: 'Kalinga', boldSize: 11, boldHeight: -3,
    regFont: 'Kalinga', regSize: 11, regHeight: -3,
  },
  bengali: {
    boldFont: 'Vrinda', boldSize: 11, boldHeight: -1,
    regFont: 'Vrinda', regSize: 11, regHeight: -1,
  },
  assamese: {
    boldFont: 'Vrinda', boldSize: 11, boldHeight: -1,
    regFont: 'Vrinda', regSize: 11, regHeight: -1,
  },
  tamil: {
    boldFont: 'Latha', boldSize: 10, boldHeight: -2,
    regFont: 'Latha', regSize: 10, regHeight: -2,
  },
  malayalam: {
    boldFont: 'Microsoft Sans Serif', boldSize: 12, boldHeight: -3,
    regFont: 'Microsoft Sans Serif', regSize: 12, regHeight: -3,
  },
  hindi: {
    boldFont: 'Mangal', boldSize: 10, boldHeight: -5,
    regFont: 'Mangal', regSize: 10, regHeight: -5,
  },
  marathi: {
    boldFont: 'Mangal', boldSize: 10, boldHeight: -5,
    regFont: 'Mangal', regSize: 10, regHeight: -5,
  },
  gujarati: {
    boldFont: 'Shruti', boldSize: 11, boldHeight: -1,
    regFont: 'Shruti', regSize: 10, regHeight: -1,
  },
  konkani: {
    boldFont: 'Mangal', boldSize: 10, boldHeight: -5,
    regFont: 'Mangal', regSize: 10, regHeight: -5,
  },
  sanskrit: {
    boldFont: 'Mangal', boldSize: 10, boldHeight: -5,
    regFont: 'Mangal', regSize: 10, regHeight: -5,
  },
  chhattisgarhi: {
    boldFont: 'Kruti Dev 010', boldSize: 10, boldHeight: -5,
    regFont: 'Kruti Dev 010', regSize: 10, regHeight: -5,
  },
  urdu: {
    boldFont: 'Mangal', boldSize: 10, boldHeight: -5,
    regFont: 'Mangal', regSize: 10, regHeight: -5,
  },
  english: {
    boldFont: 'Microsoft Sans Serif', boldSize: 12, boldHeight: 0,
    regFont: 'Microsoft Sans Serif', regSize: 12, regHeight: 0,
  },
};

/**
 * Resolve font configuration by language name (case-insensitive).
 * Returns a font config object matching .NET font_names structure:
 * { full_bold_font, full_bold_size, full_bold_height, full_reg_font, full_reg_size, full_reg_height, half_* }
 * @param {string} languageName - Language name (e.g., 'Telugu', 'Hindi', 'Tamil')
 * @returns {object} Font configuration object
 */
export function resolveFontConfigByLanguage(languageName) {
  if (!languageName) {
    return {
      full_bold_font: 'Microsoft Sans Serif', full_bold_size: 12, full_bold_height: 0,
      full_reg_font: 'Microsoft Sans Serif', full_reg_size: 12, full_reg_height: 0,
      half_bold_font: 'Microsoft Sans Serif', half_bold_size: 8, half_bold_height: 0,
      half_reg_font: 'Microsoft Sans Serif', half_reg_size: 8, half_reg_height: 0,
    };
  }

  const key = languageName.toLowerCase().trim();
  const defaults = LANGUAGE_FONT_DEFAULTS[key];

  if (!defaults) {
    // Fallback to English defaults
    return resolveFontConfigByLanguage('english');
  }

  const { boldFont, boldSize, boldHeight, regFont, regSize, regHeight } = defaults;

  return {
    full_bold_font: boldFont, full_bold_size: boldSize, full_bold_height: boldHeight,
    full_reg_font: regFont, full_reg_size: regSize, full_reg_height: regHeight,
    half_bold_font: boldFont, half_bold_size: Math.max(8, Math.floor(boldSize * 0.7)), half_bold_height: boldHeight,
    half_reg_font: regFont, half_reg_size: Math.max(8, Math.floor(regSize * 0.7)), half_reg_height: regHeight,
  };
}

/**
 * Update defaultFontNames for a language channel based on selected language.
 * @param {number} languageNo - Channel index (1=Reg1, 2=Reg2)
 * @param {string} languageName - Language name to set defaults for
 */
export function setFontDefaultsForLanguage(languageNo, languageName) {
  if (languageNo < 1 || languageNo > 2) return;
  const config = resolveFontConfigByLanguage(languageName);
  defaultFontNames[languageNo] = config;
}

/**
 * Get font info from font_names array (mirrors .NET font_names[language_no] lookup).
 * @param {number} languageNo - Language channel index (1=Reg1, 2=Reg2)
 * @param {number} fontType - Font type constant (0=16-regular, 1=16-bold, 2=8-regular, 3=8-bold)
 * @returns {{fontName: string, fontSize: number, yPos: number}}
 */
export function getFontInfo(languageNo, fontType = 0) {
  let fontConfig = defaultFontNames[languageNo];

  if (!fontConfig) {
    fontConfig = {
      full_reg_font: 'Microsoft Sans Serif', full_reg_size: 12, full_reg_height: 0,
      full_bold_font: 'Microsoft Sans Serif', full_bold_size: 12, full_bold_height: 0,
      half_reg_font: null, half_reg_size: 0, half_reg_height: 0,
      half_bold_font: null, half_bold_size: 0, half_bold_height: 0,
    };
  }

  if (!fontConfig.full_reg_font) {
    fontConfig.full_reg_font = 'Microsoft Sans Serif';
    fontConfig.full_reg_size = 12;
    fontConfig.full_reg_height = 0;
  }
  if (!fontConfig.full_bold_font) {
    fontConfig.full_bold_font = 'Microsoft Sans Serif';
    fontConfig.full_bold_size = 12;
    fontConfig.full_bold_height = 0;
  }

  let reg_font_name, font_size, yPos;

  if (fontType === 0) {
    reg_font_name = fontConfig.full_reg_font;
    font_size = fontConfig.full_reg_size;
    yPos = fontConfig.full_reg_height;
  } else if (fontType === 1) {
    reg_font_name = fontConfig.full_bold_font;
    font_size = fontConfig.full_bold_size;
    yPos = fontConfig.full_bold_height;
  } else if (fontType === 2) {
    reg_font_name = fontConfig.half_reg_font || fontConfig.full_reg_font;
    font_size = fontConfig.half_reg_size || 8;
    yPos = fontConfig.half_reg_height || fontConfig.full_reg_height;
  } else {
    reg_font_name = fontConfig.half_bold_font || fontConfig.full_reg_font;
    font_size = fontConfig.half_bold_size || 8;
    yPos = fontConfig.half_bold_height || fontConfig.full_bold_height;
  }

  return { fontName: reg_font_name, fontSize: font_size, yPos };
}

// ============================================
// PROTOCOL CONSTANTS (from clsDefines.cs)
// ============================================

export const PACKET_CONSTANTS = {
  // Header bytes
  HEADER1: 0xAA,
  HEADER2: 0xCC,

  // Addresses
  VMU_ADDR: 1,
  FD_ADDR: 2,    // Front Display
  SD_ADDR: 3,    // Side Display
  RD_ADDR: 4,    // Rear Display
  ID_ADDR: 5,    // Internal Display
  GPS_ADDR: 6,
  SD_ART_ADDR: 6,
  ID_ART_ADDR: 7,

  // Packet type
  DATA_PKT: 0x80,

  // Header byte offsets
  HEADER_BYTE1: 0,
  HEADER_BYTE2: 1,
  PKT_LEN_MSB_BYTE: 2,
  PKT_LEN_LSB_BYTE: 3,
  SRC_ADDR_BYTE: 4,
  DES_ADDR_BYTE: 5,
  FC_BYTE: 6,
  DATA_BYTE: 7,

  // Board types (matches .NET PacketConstants.cs)
  FRONT_DB: 0,
  SIDE_DB: 1,
  REAR_DB: 2,
  INTERNAL_DB: 3,

  // Font types
  FONT_16_REGULAR: 0,
  FONT_16_BOLD: 1,
  FONT_8_REGULAR: 2,
  FONT_8_BOLD: 3,
  FONT_5_REGULAR: 4,
  FONT_5_BOLD: 5,
  FONT_6_REGULAR: 6,
  FONT_6_BOLD: 7,
  FONT_7_REGULAR: 8,
  FONT_7_BOLD: 9,
  FONT_9_REGULAR: 10,
  FONT_9_BOLD: 11,
  FONT_10_REGULAR: 12,
  FONT_10_BOLD: 13,
  FONT_11_REGULAR: 14,
  FONT_11_BOLD: 15,

  // Position constants (display modes)
  SCR_FULL: 0,
  SCR_UPR: 1,
  SCR_LOW: 2,
  FXD_FULL: 3,
  FXD_UPR: 4,
  FXD_LOW: 5,
  ALTER_FULL: 6,
  ALTER_UPR: 7,
  ALTER_LOW: 8,
  FLASH_FULL: 9,
  FLASH_UPR: 10,
  FLASH_LOW: 11,
  FLASH_BOTTOM_5_BIT: 12,
  FLASH_BOTTOM_6_BIT: 13,
  FLASH_BOTTOM_7_BIT: 14,
  FLASH_BOTTOM_9_BIT: 15,
  FLASH_BOTTOM_10_BIT: 16,
  FLASH_BOTTOM_11_BIT: 17,
  FLASH_UP_5_BIT: 18,
  FLASH_UP_6_BIT: 19,
  FLASH_UP_7_BIT: 20,
  FLASH_UP_9_BIT: 21,
  FLASH_UP_10_BIT: 22,
  FLASH_UP_11_BIT: 23,

  // Route positions
  ROUTE_LFT_FULL: 0,
  ROUTE_LFT_UPR: 1,
  ROUTE_LFT_LOW: 2,
  ROUTE_LFT_FXD: 3,
  ROUTE_RHT_FULL: 4,
  ROUTE_RHT_UPR: 5,
  ROUTE_RHT_LOW: 6,
  ROUTE_RHT_FXD: 7,
  ROUTE_CTR_FULL: 8,
  ROUTE_CTR_UPR: 9,
  ROUTE_CTR_LOW: 10,
  ROUTE_CTR_FXD: 11,

  // Via positions
  VIA_FULL: 0,
  VIA_UPR: 1,
  VIA_LOW: 2,
  VIA_FULL_REVERSE: 4,
  VIA_UPR_REVERSE: 5,
  VIA_LOW_REVERSE: 6,

  // Internal display positions
  INT_SCROLL_FULL: 0,
  INT_SCROLL_UP: 1,
  INT_SCROLL_BOTTOM: 2,
  INT_FIXED_FULL: 3,
  INT_FIXED_UP: 4,
  INT_FIXED_BOTTOM: 5,
  INT_FLASH_FULL: 6,
  INT_FLASH_UP: 7,
  INT_FLASH_BOTTOM: 8,
  INT_SCROLL_FULL_REVERSE: 9,
  INT_SCROLL_UP_REVERSE: 10,
  INT_SCROLL_BOTTOM_REVERSE: 11,
  INT_FIXED_FULL_REVERSE: 12,
  INT_FIXED_UP_REVERSE: 13,
  INT_FIXED_BOTTOM_REVERSE: 14,
  INT_FLASH_FULL_REVERSE: 15,
  INT_FLASH_UP_REVERSE: 16,
  INT_FLASH_BOTTOM_REVERSE: 17,

  // Speed constants
  MIN_SCR_SPEED: 10,
  DEFAULT_SCR_SPEED_FD_SD_RD: 8,

  // Buffer sizes
  MAX_PKT_BUFFER_SIZE: 40000,
  MAX_ROUTE_BITMAP_LEN: 2000,
  MAX_SRC_DES_BITMAP_LEN: 2000,
  MAX_VIA_BITMAP_LEN: 11000,
  MAX_SLOGAN_BITMAP_LEN: 3000,

  // Display types for slogans (matches .NET PacketConstants.cs)
  FRONT_BUS_DISPLAY_DEFAULT: 0,
  REAR_BUS_DISPLAY_DEFAULT: 1,
  SIDE_BUS_DISPLAY_DEFAULT: 2,
  INTERNAL_BUS_DISPLAY_DEFAULT: 3,
  INTERNAL_PRELOAD_BUS_DISPLAY_DEFAULT: 4,
  SPECIALMESSAGES_ALL_BUS_DISPLAY_DEFAULT: 5,
  LOCATION_BASED_ADS_BUS_DISPLAY_DEFAULT: 6,
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Write a 16-bit big-endian length value into buffer at offset
 */
function writeBigEndian16(buffer, offset, value) {
  const uint16 = new Uint16Array(1);
  uint16[0] = value;
  buffer[offset] = uint16[0] >> 8;     // MSB
  buffer[offset + 1] = uint16[0] & 0xFF; // LSB
}

/**
 * Read a 16-bit big-endian length value from buffer at offset
 */
function readBigEndian16(buffer, offset) {
  return (buffer[offset] << 8) | buffer[offset + 1];
}

/**
 * Compute CRC-ITU-16 checksum (CRC-16/CCITT-FALSE)
 * Exact match of prepare_checksum in frmRouteConfig.cs:195-237
 * CRC starts at index 2, loops until (length - 2)
 * Writes CRC high byte at [length-2] and low byte at [length-1]
 */
export function computeChecksum(buffer, length) {
  let CRCITTSum = 0xFFFF;  // Initial value
  let index = 2;
  let ByteValue = 0;
  let bitindex = 0;
  let temp = 0;

  while (index < (length - 2)) {
    temp = buffer[index];
    ByteValue = temp;
    ByteValue <<= 8;
    bitindex = 0;
    while (bitindex < 8) {
      if (((CRCITTSum ^ ByteValue) & 0x8000) !== 0) {
        CRCITTSum = (CRCITTSum << 1) ^ 0x1021;
      } else {
        CRCITTSum <<= 1;
      }
      ByteValue <<= 1;
      bitindex++;
    }
    index++;
  }
  // Mask to 16 bits
  CRCITTSum &= 0xFFFF;
  // Write CRC - high byte first, then low byte
  buffer[length - 2] = (CRCITTSum >> 8) & 0xFF;  // High byte
  buffer[length - 1] = CRCITTSum & 0xFF;          // Low byte
}

/**
 * Convert regional language text to LED bitmap data.
 * Matches .NET FontBitmapService.EncodeTextToBitmap behavior:
 * - ASCII-only text: use embedded font bitmaps (getCharBitmap) character by character
 * - Non-ASCII text: use canvas rendering (GDI+ equivalent)
 *
 * @param {string} message - Text to render (supports regional scripts)
 * @param {number} fontType - Font type constant (0-17)
 * @param {number} position - Display position constant
 * @param {number} languageNo - Language channel index (1=Reg1, 2=Reg2) for font config lookup
 * @param {string|null} fontNameOverride - Optional direct font name override
 * @returns {Uint8Array} Bitmap byte array
 */
export function encodeTextToBitmap(message, fontType = PACKET_CONSTANTS.FONT_16_REGULAR, position = PACKET_CONSTANTS.SCR_FULL, languageNo = 1, fontNameOverride = null) {
  if (!message || message === '') return new Uint8Array(0);

  // Check if text is ASCII-only (charCode 0-127)
  // If ASCII, use embedded font bitmaps (matches C# FontBitmapService.EncodeTextToBitmap)
  const isAsciiOnly = [...message].every(ch => ch.charCodeAt(0) <= 127);

  if (isAsciiOnly) {
    return encodeTextToFontBitmap(message, fontType);
  }

  // Non-ASCII text: use canvas rendering (GDI+ equivalent)
  return encodeTextToCanvasBitmap(message, fontType, position, languageNo, fontNameOverride);
}

/**
 * Encode ASCII text using embedded font bitmaps (matches C# FontBitmapService.GetCharBitmap).
 * Renders each character individually and concatenates bitmap data.
 * @param {string} message - ASCII text to encode
 * @param {number} fontType - Font type constant (0-17)
 * @returns {Uint8Array} Concatenated bitmap bytes
 */
function encodeTextToFontBitmap(message, fontType) {
  // Append trailing space (matches .NET: text += " ")
  message = message + " ";

  const allBits = [];
  for (let i = 0; i < message.length; i++) {
    const ch = message.charCodeAt(i);
    if (ch < 32 || ch > 127) {
      // Non-ASCII character: skip (shouldn't happen since we check isAsciiOnly)
      continue;
    }
    const bitmap = getCharBitmap(ch, fontType);
    if (bitmap && bitmap.length > 0) {
      allBits.push(bitmap);
    } else {
      // Character not in font table: add 1-byte space (matches .NET fallback)
      allBits.push(new Uint8Array([0x00]));
    }
  }

  if (allBits.length === 0) return new Uint8Array(0);

  // Concatenate all character bitmaps
  let totalLength = 0;
  for (const bitmap of allBits) totalLength += bitmap.length;
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const bitmap of allBits) {
    result.set(bitmap, offset);
    offset += bitmap.length;
  }
  return result;
}

/**
 * Get the appropriate Windows font for a given Unicode character.
 * Ported from C# FontBitmapService.GetRegionalFontName().
 */
export function getRegionalFontName(charCode) {
  if (charCode >= 0x0900 && charCode <= 0x097F) return 'Mangal';           // Devanagari (Hindi/Marathi)
  if (charCode >= 0x0980 && charCode <= 0x09FF) return 'Vrinda';           // Bengali
  if (charCode >= 0x0C00 && charCode <= 0x0C7F) return 'Gautami';          // Telugu
  if (charCode >= 0x0A80 && charCode <= 0x0AFF) return 'Shruti';           // Gujarati
  if (charCode >= 0x0C80 && charCode <= 0x0CFF) return 'Noto Sans Kannada'; // Kannada
  if (charCode >= 0x0A00 && charCode <= 0x0A7F) return 'Raavi';            // Gurmukhi (Punjabi)
  if (charCode >= 0x0B80 && charCode <= 0x0BFF) return 'Noto Sans Tamil';  // Tamil
  return null; // No regional font needed (e.g., ASCII, or unknown script)
}

/**
 * Validate that the configured font can render the text's script.
 * Ported from C# FontBitmapService.ValidateFontForText().
 * If the font doesn't support the Unicode range of characters in the text,
 * substitute with the appropriate regional font.
 * @param {string} text - Text to check
 * @param {string} configuredFont - Currently configured font name
 * @returns {string} The validated/substituted font name
 */
export function validateFontForText(text, configuredFont) {
  if (!text) return configuredFont;

  let regionalFont = null;
  let regionalCount = 0;

  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    if (charCode > 0x7F) {
      const neededFont = getRegionalFontName(charCode);
      if (neededFont && neededFont !== configuredFont) {
        if (regionalFont === null) {
          regionalFont = neededFont;
          regionalCount = 1;
        } else {
          regionalCount++;
        }
      }
    }
  }

  if (regionalFont && regionalCount > 0) {
    console.log(`[PacketGenerator] Font substitution: "${configuredFont}" -> "${regionalFont}" (${regionalCount} chars need ${regionalFont})`);
    return regionalFont;
  }

  return configuredFont;
}

/**
 * Encode text using canvas rendering (GDI+ equivalent).
 * Used for non-ASCII text where embedded font bitmaps are not available.
 * @param {string} message - Text to render
 * @param {number} fontType - Font type constant (0-15)
 * @param {number} position - Display position constant
 * @param {number} languageNo - Language channel index (1=Reg1, 2=Reg2)
 * @param {string|null} fontNameOverride - Optional direct font name override
 * @returns {Uint8Array} Bitmap byte array
 */
function encodeTextToCanvasBitmap(message, fontType, position, languageNo, fontNameOverride) {
  // 1. .NET Appends a space
  message = message + " ";

  // 2. Determine Lines (Height) based on Position
  let lines = 8;
  if ([PACKET_CONSTANTS.SCR_FULL, PACKET_CONSTANTS.FXD_FULL, PACKET_CONSTANTS.ALTER_FULL, PACKET_CONSTANTS.FLASH_FULL].includes(position)) {
    lines = 16;
  }

  // 3. Determine Font Size, Style, and Name based on Font Type + Language (matches .NET font_names lookup)
  let fontSize, yPos, isBold, fontName;

  if (fontNameOverride) {
    // Direct font name override
    isBold = (fontType === PACKET_CONSTANTS.FONT_16_BOLD || fontType === PACKET_CONSTANTS.FONT_8_BOLD);
    if (fontType === PACKET_CONSTANTS.FONT_16_REGULAR || fontType === PACKET_CONSTANTS.FONT_16_BOLD) {
      fontSize = 12;
      yPos = 0;
    } else if (fontType === PACKET_CONSTANTS.FONT_8_REGULAR || fontType === PACKET_CONSTANTS.FONT_8_BOLD) {
      fontSize = 8;
      yPos = 0;
    } else {
      fontSize = 12;
      yPos = 0;
    }
    fontName = fontNameOverride;
  } else {
    // Use font_names lookup (matches .NET behavior)
    const fontInfo = getFontInfo(languageNo, fontType);
    fontSize = fontInfo.fontSize;
    yPos = fontInfo.yPos;
    isBold = (fontType === PACKET_CONSTANTS.FONT_16_BOLD || fontType === PACKET_CONSTANTS.FONT_8_BOLD);
    fontName = fontInfo.fontName;
  }

  // 3.5. Validate font can render the text's script (matches C# ValidateFontForText)
  fontName = validateFontForText(message, fontName);

  // 4. Calculate Dimensions (matches C# no_columns = font_size * message.Length + 30)
  const noColumns = (fontSize * message.length) + 30;
  const canvasHeight = lines + 8; // Match C# BMP height

  // 5. Create Canvas (works in both Node.js and browser)
  let canvas, ctx;
  try {
    // Browser environment: use document.createElement
    if (typeof document !== 'undefined') {
      canvas = document.createElement('canvas');
      canvas.width = noColumns;
      canvas.height = canvasHeight;
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    } else {
      // Node.js environment: use canvas package (npm install canvas)
      if (!createCanvas) return new Uint8Array(0);
      canvas = createCanvas(noColumns, canvasHeight);
      ctx = canvas.getContext('2d');
    }
  } catch {
    return new Uint8Array(0);
  }

  if (!ctx) return new Uint8Array(0);

  // 6. Setup Graphics (Equivalent to BMP_Graphics)
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  const fontWeight = isBold ? 'bold' : 'normal';
  // Build font family with proper fallback chain (matches Windows GDI+ fallback)
  const fontFamily = `"${fontName}", "Arial Unicode MS", sans-serif`;
  // GDI+ GraphicsUnit.Point at 96 DPI = fontSize pixels (no conversion needed)
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Draw string in Red
  ctx.fillStyle = 'red';
  ctx.fillText(message, 0, yPos);

  // 7. Read Pixels and Scan Vertically (Column by Column)
  const regBitMap = new Uint8Array(noColumns * 2 + 30);
  const imageData = ctx.getImageData(0, 0, noColumns, lines).data;

  let byteIndex = 0;
  let bitIndex = 0;

  for (let i = 0; i < noColumns; i++) {
    for (let j = 0; j < lines; j++) {
      const pixelIndex = (j * canvas.width + i) * 4;
      const r = imageData[pixelIndex];

      // .NET: if (BMP.GetPixel(i, j).R == 255)
      // Use exact match r === 255 to match C# GDI+ behavior
      if (r === 255) {
        regBitMap[byteIndex] |= (1 << bitIndex);
      }

      bitIndex++;
      if (bitIndex > 7) {
        bitIndex = 0;
        byteIndex++;
      }
    }
  }

  // 8. Trimming trailing zeros (Matches C# while (i > 0) ...)
  let actualLen = regBitMap.length;
  while (actualLen > 0 && regBitMap[actualLen - 1] === 0) {
    actualLen--;
  }

  // .NET: i = i + 1; reg_bit_map[i] = 0;
  actualLen++;

  // .NET: if (i % 2 == 0) { bitmap_length = i; } else { reg_bit_map[i] = 0; bitmap_length = i + 1; }
  if (actualLen % 2 !== 0) {
    actualLen++;
  }

  return regBitMap.slice(0, actualLen);
}

/**
 * Encode text as raw ASCII bytes (for non-bitmap mode where board renders text itself)
 * @param {string} text - Text to encode
 * @param {number} fontType - Font type constant (unused, for API compatibility)
 * @returns {Uint8Array} ASCII byte array
 */
export function encodeTextToAscii(text, fontType) {
  if (!text || text.length === 0) return new Uint8Array(0);

  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code > 127) {
      // WARNING: Non-ASCII char truncated to low byte (matches .NET (byte)text[i]&0xFF)
      // Display board may show garbled text for characters > 0xFF
      // Solution: Use bitmap mode (dataBitmap=true) for regional language texts
    }
    bytes[i] = code & 0xFF;
  }
  return bytes;
}

/**
 * Split route number into two parts matching .NET behavior (frmRouteConfig.cs).
 * The .NET code splits by '/' first, then by ' ' if no '/' found.
 * Numeric part goes to part1, alphabetic part goes to part2.
 * @param {string} routeNo - Route number string
 * @returns {{part1: string, part2: string}} Split route number parts
 */
function splitRouteNumber(routeNo) {
  if (!routeNo || routeNo.trim().length === 0) {
    return { part1: '', part2: '' };
  }

  routeNo = routeNo.trim();

  // Split by '/' first (used for FXD positions in .NET)
  let parts = routeNo.split('/');
  if (parts.length >= 2) {
    return {
      part1: parts[0].trim(),
      part2: parts.slice(1).join('/').trim(),
    };
  }

  // Split by space
  parts = routeNo.split(' ');
  if (parts.length >= 2) {
    // Find where numbers end and letters begin
    let numEnd = -1;
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] && /\D/.test(parts[i][0])) {
        numEnd = i;
        break;
      }
    }
    if (numEnd > 0) {
      return {
        part1: parts.slice(0, numEnd).join(' ').trim(),
        part2: parts.slice(numEnd).join(' ').trim(),
      };
    }
    return {
      part1: parts[0].trim(),
      part2: parts.slice(1).join(' ').trim(),
    };
  }

  // Single part
  return { part1: routeNo, part2: '' };
}

/**
 * Interleave two bitmap arrays with padding zeros, matching .NET behavior
 * (frmRouteConfig.cs:2239-2277).
 *
 * Pattern: b1[0], b2[0], b1[1], b2[1], ...
 * When one bitmap is shorter, padding zeros (0x00) fill the gaps.
 *
 * @param {Uint8Array} bitmap1 - First bitmap array
 * @param {Uint8Array} bitmap2 - Second bitmap array
 * @returns {Uint8Array} Interleaved result with padding zeros
 */
export function interleaveBitmapsWithPadding(bitmap1, bitmap2) {
  const len1 = bitmap1.length;
  const len2 = bitmap2.length;
  const maxLen = Math.max(len1, len2);

  // .NET allocates: max(bitmap_length1, bitmap_length2) * 2 + 2
  // and fills via interleaving loop with padding zeros
  const result = new Uint8Array(maxLen * 2);
  let k = 0;

  if (len1 >= len2) {
    for (let l = 0; l < len1; l++) {
      result[k++] = bitmap1[l];
      if (l < len2) {
        result[k++] = bitmap2[l];
      } else {
        result[k++] = 0; // Padding zero for shorter bitmap2
      }
    }
  } else {
    for (let l = 0; l < len2; l++) {
      if (l < len1) {
        result[k++] = bitmap1[l];
      } else {
        result[k++] = 0; // Padding zero for shorter bitmap1
      }
      result[k++] = bitmap2[l];
    }
  }

  return result;
}

/**
 * Encode route number with proper .NET-style splitting, bitmap generation,
 * and interleaving with padding zeros.
 * @param {string} routeNo - Route number string
 * @param {number} routeFont - Font type
 * @param {number} routePos - Position constant
 * @param {boolean} dataBitmap - Whether to use bitmap mode
 * @returns {Uint8Array} Encoded route data with padding
 */
export function encodeRouteNumber(routeNo, routeFont, routePos, dataBitmap) {
  // For non-FXD ASCII mode, write raw route data without splitting (matches .NET frmRouteConfig.cs:383)
  // The .NET iterates RouteNo[i] with i+=2 over UTF-16 bytes, producing ASCII low bytes
  // Splitting by "/" only applies to FXD positions
  const isFxd = (routePos >= PACKET_CONSTANTS.ROUTE_LFT_FXD &&
                 routePos <= PACKET_CONSTANTS.ROUTE_CTR_FXD);

  if (!isFxd && !dataBitmap) {
    // Non-FXD ASCII: write raw route data bytes (no splitting)
    return encodeTextToAscii(routeNo);
  }

  const { part1, part2 } = splitRouteNumber(routeNo);

  if (!part1 && !part2) {
    return new Uint8Array(0);
  }

  if (dataBitmap) {
    const bitmap1 = part1 ? encodeTextToBitmap(part1, routeFont, routePos) : new Uint8Array(0);
    const bitmap2 = part2 ? encodeTextToBitmap(part2, routeFont, routePos) : new Uint8Array(0);

    // If both parts exist, interleave with padding zeros
    if (bitmap1.length > 0 && bitmap2.length > 0) {
      return interleaveBitmapsWithPadding(bitmap1, bitmap2);
    }
    // If only one part, return it directly
    return bitmap1.length > 0 ? bitmap1 : bitmap2;
  } else {
    // FXD ASCII mode: .NET uses Unicode.GetBytes(part1 + part2) then writes with i+=2 stride
    // This produces sequential bytes (part1 then part2), NOT interleaved
    // (frmRouteConfig.cs:2036-2041, 2051)
    const combined = (part1 || '') + (part2 || '');
    return encodeTextToAscii(combined);
  }
}

/**
 * Get destination address from board type
 */
export function getDestAddress(boardType) {
  switch (boardType) {
    case PACKET_CONSTANTS.FRONT_DB:
      return PACKET_CONSTANTS.FD_ADDR;
    case PACKET_CONSTANTS.SIDE_DB:
      return PACKET_CONSTANTS.SD_ADDR;
    case PACKET_CONSTANTS.REAR_DB:
      return PACKET_CONSTANTS.RD_ADDR;
    case PACKET_CONSTANTS.INTERNAL_DB:
      return PACKET_CONSTANTS.ID_ADDR;
    default:
      return PACKET_CONSTANTS.FD_ADDR;
  }
}

// ============================================
// PACKET GENERATORS
// ============================================

/**
 * Generate Route Packet (.fdb, .sdb, .rdb)
 * @param {object} options - Packet generation options
 * @param {string} options.routeNo - Route number
 * @param {string} options.sourceStn - Source station name
 * @param {string} options.destStn - Destination station name
 * @param {string} options.viaStn - Via station name (optional)
 * @param {number} options.boardType - Board type (FRONT_DB, SIDE_DB, REAR_DB)
 * @param {number} options.routeFont - Route font type
 * @param {number} options.routePos - Route position mode
 * @param {number} options.routeSpeed - Route scroll speed
 * @param {number} options.srcFont - Source font type
 * @param {number} options.srcPos - Source position mode
 * @param {number} options.srcSpeed - Source scroll speed
 * @param {number} options.desFont - Destination font type
 * @param {number} options.desPos - Destination position mode
 * @param {number} options.desSpeed - Destination scroll speed
 * @param {number} options.viaFont - Via font type
 * @param {number} options.viaPos - Via position mode
 * @param {number} options.viaSpeed - Via scroll speed
 * @param {boolean} options.dataSave - Save flag
 * @param {boolean} options.dataBitmap - Bitmap flag
 * @param {Array} options.languages - Array of language objects {code, routeNo, sourceStn, destStn, viaStn}
 * @returns {Uint8Array} Binary packet data
 */
export function generateRoutePacket(options = {}) {
  // Normalize PascalCase (from serialService.js/packetEngineClient.js) to camelCase
  const o = {
    routeNo: options.routeNo ?? options.RouteNo ?? '',
    sourceStn: options.sourceStn ?? options.SourceStn ?? '',
    destStn: options.destStn ?? options.DestStn ?? '',
    viaStn: options.viaStn ?? options.ViaStn ?? '',
    boardType: options.boardType ?? options.BoardType ?? PACKET_CONSTANTS.FRONT_DB,
    routeFont: options.routeFont ?? options.RouteFont ?? PACKET_CONSTANTS.FONT_16_BOLD,
    routePos: options.routePos ?? options.RoutePos ?? PACKET_CONSTANTS.ROUTE_LFT_FULL,
    routeSpeed: options.routeSpeed ?? options.RouteSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
    srcFont: options.srcFont ?? options.SrcFont ?? PACKET_CONSTANTS.FONT_16_BOLD,
    srcPos: options.srcPos ?? options.SrcPos ?? PACKET_CONSTANTS.SCR_FULL,
    srcSpeed: options.srcSpeed ?? options.SrcSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
    desFont: options.desFont ?? options.DesFont ?? PACKET_CONSTANTS.FONT_16_BOLD,
    desPos: options.desPos ?? options.DesPos ?? PACKET_CONSTANTS.SCR_FULL,
    desSpeed: options.desSpeed ?? options.DesSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
    viaFont: options.viaFont ?? options.ViaFont ?? PACKET_CONSTANTS.FONT_16_BOLD,
    viaPos: options.viaPos ?? options.ViaPos ?? PACKET_CONSTANTS.VIA_FULL,
    viaSpeed: options.viaSpeed ?? options.ViaSpeed ?? PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
    dataSave: options.dataSave ?? options.DataSave ?? false,
    dataBitmap: options.dataBitmap ?? options.DataBitmap ?? false,
    languages: options.languages ?? options.Languages ?? null,
  };

  const {
    routeNo, sourceStn, destStn, viaStn, boardType,
    routeFont, routePos, routeSpeed,
    srcFont, srcPos, srcSpeed,
    desFont, desPos, desSpeed,
    viaFont, viaPos, viaSpeed,
    dataSave, dataBitmap, languages,
  } = o;

  const destAddr = getDestAddress(boardType);
  const buffer = new Uint8Array(PACKET_CONSTANTS.MAX_PKT_BUFFER_SIZE);
  let byteInc = PACKET_CONSTANTS.DATA_BYTE; // Start at byte 7 (data_save position)

  // Set header
  buffer[PACKET_CONSTANTS.HEADER_BYTE1] = PACKET_CONSTANTS.HEADER1;
  buffer[PACKET_CONSTANTS.HEADER_BYTE2] = PACKET_CONSTANTS.HEADER2;
  buffer[PACKET_CONSTANTS.SRC_ADDR_BYTE] = PACKET_CONSTANTS.VMU_ADDR;
  buffer[PACKET_CONSTANTS.DES_ADDR_BYTE] = destAddr;
  buffer[PACKET_CONSTANTS.FC_BYTE] = PACKET_CONSTANTS.DATA_PKT;
  buffer[byteInc++] = dataSave ? 1 : 0;  // data_save at byte 7
  // FIXED: data_bitmap at byte 8 — use the actual parameter value (matches .NET: req.DataBitmap)
  buffer[byteInc++] = dataBitmap ? 1 : 0;

  // Language blocks - normalize PascalCase fields in language objects
  const langList = languages ? languages.map(lang => ({
    code: lang.code ?? lang.Code ?? 'en',
    routeNo: lang.routeNo ?? lang.RouteNo,
    sourceStn: lang.sourceStn ?? lang.SourceStn,
    destStn: lang.destStn ?? lang.DestStn,
    viaStn: lang.viaStn ?? lang.ViaStn,
  })) : [{ code: 'en', routeNo, sourceStn, destStn, viaStn }];

  // Language count: only count languages that will be written (matches .NET language_cnt logic)
  const langCount = langList.length;
  buffer[byteInc++] = langCount;

  for (let langIndex = 0; langIndex < langList.length; langIndex++) {
    const lang = langList[langIndex];

    // Type flags per language (matches .NET PacketBuilder.cs / frmRouteConfig.cs)
    // English (langIndex=0): type = 0x00
    // Reg1 (langIndex=1): type = 0x0E
    // Reg2 (langIndex=2): type = 0x0E
    const type = (langIndex === 0) ? 0x00 : 0x0E;
    buffer[byteInc++] = type;

    // Use nullish coalescing so empty strings stay empty (don't fall back to defaults)
    const lRouteNo = lang.routeNo ?? routeNo;
    const lSourceStn = lang.sourceStn ?? sourceStn;
    const lDestStn = lang.destStn ?? destStn;
    const lViaStn = lang.viaStn ?? viaStn;

    // Helper: Write a data block in exact .NET format.
    // C# WriteDataBlock (PacketBuilder.cs): [len_high][len_low][font][pos][speed][data...]
    // Empty blocks write only [0x00][0x00] (no metadata).
    const writeDataBlock = (data, font, position, speed) => {
      if (!data || data.length === 0) {
        buffer[byteInc++] = 0;
        buffer[byteInc++] = 0;
        return;
      }
      // 2-byte big-endian length
      buffer[byteInc++] = (data.length >> 8) & 0xFF;
      buffer[byteInc++] = data.length & 0xFF;
      // font/pos/speed metadata (matches C# WriteDataBlock)
      buffer[byteInc++] = font;
      buffer[byteInc++] = position;
      buffer[byteInc++] = speed;
      // data payload
      for (let i = 0; i < data.length; i++) {
        buffer[byteInc++] = data[i];
      }
    };

    // Route section — route numbers are ALWAYS ASCII-encoded, regardless of dataBitmap or language.
    // .NET PacketBuilder.cs: EncodeTextToAsciiLowBytes(lRouteNo) for ALL languages.
    // Regional route numbers are typically empty (no separate route number per language in .NET).
    const routeData = encodeTextToAscii(lRouteNo);
    writeDataBlock(routeData, routeFont, routePos, routeSpeed);

    // Source station section — .NET format: [len_high][len_low][font][pos][speed][data...]
    const srcData = langIndex >= 1
      ? encodeTextToBitmap(lSourceStn, srcFont, srcPos, langIndex)
      : encodeTextToAscii(lSourceStn, srcFont);
    writeDataBlock(srcData, srcFont, srcPos, srcSpeed);

    // Destination station section — .NET format: [len_high][len_low][font][pos][speed][data...]
    const desData = langIndex >= 1
      ? encodeTextToBitmap(lDestStn, desFont, desPos, langIndex)
      : encodeTextToAscii(lDestStn, desFont);
    writeDataBlock(desData, desFont, desPos, desSpeed);

    // Via station section — .NET format: [len_high][len_low][font][pos][speed][data...]
    const viaData = langIndex >= 1
      ? encodeTextToBitmap(lViaStn, viaFont, viaPos, langIndex)
      : encodeTextToAscii(lViaStn, viaFont);
    writeDataBlock(viaData, viaFont, viaPos, viaSpeed);
  }

  // Calculate packet length
  let pktLength = byteInc;
  
  // .NET writes 10 zero-pairs after all language blocks (frmRouteConfig.cs:1791-1798)
  // This is done for ALL route packets regardless of board type
  for (let i = 0; i < 10; i++) {
    buffer[byteInc++] = 0;
    buffer[byteInc++] = 0;
  }
  pktLength = byteInc;
  
  // Write packet length to bytes 2-3 BEFORE adding CRC
  // (matches .NET: pkt_length is written without CRC bytes included)
  buffer[PACKET_CONSTANTS.PKT_LEN_MSB_BYTE] = (pktLength >> 8) & 0xFF;
  buffer[PACKET_CONSTANTS.PKT_LEN_LSB_BYTE] = pktLength & 0xFF;

  // Add 2 bytes for CRC at end (only for slice length and CRC calculation)
  pktLength += 2;

  // Compute and write CRC checksum
  computeChecksum(buffer, pktLength);

  return buffer.slice(0, pktLength);
  
}

/**
 * Generate Slogan Packet (.ids)
 * Used for Front/Side/Rear/Internal slogans
 * @param {object} options
 * @param {string} options.sloganText - Slogan text
 * @param {number} options.boardType - Board type
 * @param {number} options.fontType - Font type
 * @param {number} options.position - Display position mode
 * @param {number} options.scrollSpeed - Scroll speed
 * @param {boolean} options.dataSave - Save flag
 * @param {boolean} options.dataBitmap - Bitmap flag
 * @returns {Uint8Array} Binary packet data
 */
export function generateSloganPacket(options = {}) {
  const {
    sloganText = '',
    boardType = PACKET_CONSTANTS.INTERNAL_BUS_DISPLAY_DEFAULT,
    fontType = PACKET_CONSTANTS.FONT_8_REGULAR,
    position = PACKET_CONSTANTS.INT_SCROLL_FULL,
    scrollSpeed = PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
    dataSave = true,
    dataBitmap = false,
  } = options;

  const destAddr = getDestAddressForSlogan(boardType);
  const buffer = new Uint8Array(PACKET_CONSTANTS.MAX_PKT_BUFFER_SIZE);
  let byteInc = 10;

  // Header
  buffer[PACKET_CONSTANTS.HEADER_BYTE1] = PACKET_CONSTANTS.HEADER1;
  buffer[PACKET_CONSTANTS.HEADER_BYTE2] = PACKET_CONSTANTS.HEADER2;
  buffer[PACKET_CONSTANTS.SRC_ADDR_BYTE] = PACKET_CONSTANTS.VMU_ADDR;
  buffer[PACKET_CONSTANTS.DES_ADDR_BYTE] = destAddr;
  buffer[PACKET_CONSTANTS.FC_BYTE] = PACKET_CONSTANTS.DATA_PKT;
  buffer[PACKET_CONSTANTS.DATA_BYTE] = dataSave ? 1 : 0;
  buffer[byteInc++] = dataBitmap ? 1 : 0;

  // Language count
  buffer[byteInc++] = 1;

  // Type flags
  buffer[byteInc++] = dataBitmap ? 1 : 0;

  // Slogan data section
  const sloganData = dataBitmap
    ? encodeTextToBitmap(sloganText, fontType, position)
    : encodeTextToAscii(sloganText, fontType);
  
  // Slogan length
  writeBigEndian16(buffer, byteInc, sloganData.length);
  byteInc += 2;

  if (sloganData.length > 0) {
    buffer[byteInc++] = fontType;
    buffer[byteInc++] = position;
    buffer[byteInc++] = scrollSpeed;
    // NOTE: scrollCount is NOT part of the slogan packet structure (matches .NET)
    for (let i = 0; i < sloganData.length; i++) {
      buffer[byteInc++] = sloganData[i];
    }
  }

  // Packet length + CRC
  let pktLength = byteInc + 2;
  buffer[PACKET_CONSTANTS.PKT_LEN_LSB_BYTE] = pktLength & 0xFF;
  buffer[PACKET_CONSTANTS.PKT_LEN_MSB_BYTE] = (pktLength >> 8) & 0xFF;
  computeChecksum(buffer, pktLength);

  return buffer.slice(0, pktLength);
}

/**
 * Generate Current Stop Packet (.cur, .nxt, .arr)
 * Matches .NET fill_internal_details (frmStationNames.cs:4250-4574)
 * @param {object} options
 * @param {string} options.stopNameLine1 - Line 1 of current/next/arrival stop
 * @param {string} options.stopNameLine2 - Line 2 of current/next/arrival stop (optional)
 * @param {string} [options.reg1StopName] - Regional language 1 stop name
 * @param {string} [options.reg2StopName] - Regional language 2 stop name
 * @param {boolean} [options.reg1Enabled] - Whether Reg1 language is enabled (matches chk_reg_language_name1)
 * @param {boolean} [options.reg2Enabled] - Whether Reg2 language is enabled (matches chk_reg_language_name2)
 * @param {number} options.fontType - Font type for English
 * @param {number} options.position - Display position for English
 * @param {number} options.scrollSpeed - Scroll speed for English
 * @param {number} options.scrollCount - Number of scrolls (0 = infinite)
 * @param {number} [options.reg1FontType] - Font type for Reg1
 * @param {number} [options.reg1Position] - Display position for Reg1
 * @param {number} [options.reg1ScrollSpeed] - Scroll speed for Reg1
 * @param {number} [options.reg2FontType] - Font type for Reg2
 * @param {number} [options.reg2Position] - Display position for Reg2
 * @param {number} [options.reg2ScrollSpeed] - Scroll speed for Reg2
 * @param {string} [options.stopName] - Backwards-compat: primary stop name
 * @param {string} [options.nextStopName] - Backwards-compat: next stop name
 * @returns {Uint8Array} Binary packet data
 */
export function generateCurPacket(options = {}) {
  const {
    stopNameLine1 = '',
    stopNameLine2 = '',
    stopName = '',
    nextStopName = '',
    reg1StopName = '',
    reg2StopName = '',
    engEnabled = false,
    reg1Enabled = false,
    reg2Enabled = false,
    fontType = PACKET_CONSTANTS.FONT_8_REGULAR,
    position = PACKET_CONSTANTS.SCR_FULL,
    scrollSpeed = PACKET_CONSTANTS.DEFAULT_SCR_SPEED_FD_SD_RD,
    scrollCount = 0,
    reg1FontType,
    reg1Position,
    reg1ScrollSpeed,
    reg2FontType,
    reg2Position,
    reg2ScrollSpeed,
    reg1FontName = null,
    reg2FontName = null,
  } = options;

  // === DIAGNOSTICS ===
  console.log('=== [generateCurPacket DIAGNOSTICS] ===');
  console.log('  stopNameLine1:', stopNameLine1);
  console.log('  stopName:', stopName);
  console.log('  reg1StopName:', reg1StopName, '(length:', reg1StopName?.length, ')');
  console.log('  reg2StopName:', reg2StopName, '(length:', reg2StopName?.length, ')');
  console.log('  engEnabled:', engEnabled);
  console.log('  reg1Enabled:', reg1Enabled);
  console.log('  reg2Enabled:', reg2Enabled);
  console.log('  fontType:', fontType, 'position:', position, 'scrollSpeed:', scrollSpeed);
  console.log('  createCanvas available:', !!createCanvas);
  console.log('  reg1FontName:', reg1FontName || '(auto: Mangal)');
  console.log('  reg2FontName:', reg2FontName || '(auto: Gautami)');
  console.log('=====================================');
  // === END DIAGNOSTICS ===

  // Resolve backwards-compat
  const line1 = stopNameLine1 || stopName;
  const line2 = stopNameLine2 || nextStopName;

  // Per-language settings (match .NET: route_data[0], route_data[1], route_data[2])
  const reg1Font = reg1FontType ?? fontType;
  const reg1Pos = reg1Position ?? position;
  const reg1Speed = reg1ScrollSpeed ?? scrollSpeed;
  const reg2Font = reg2FontType ?? fontType;
  const reg2Pos = reg2Position ?? position;
  const reg2Speed = reg2ScrollSpeed ?? scrollSpeed;

  const buffer = new Uint8Array(PACKET_CONSTANTS.MAX_PKT_BUFFER_SIZE);
  let byteInc = 0;

  // Header (Internal display)
  buffer[PACKET_CONSTANTS.HEADER_BYTE1] = PACKET_CONSTANTS.HEADER1;
  buffer[PACKET_CONSTANTS.HEADER_BYTE2] = PACKET_CONSTANTS.HEADER2;
  buffer[PACKET_CONSTANTS.SRC_ADDR_BYTE] = PACKET_CONSTANTS.VMU_ADDR;
  buffer[PACKET_CONSTANTS.DES_ADDR_BYTE] = PACKET_CONSTANTS.ID_ADDR;
  buffer[PACKET_CONSTANTS.FC_BYTE] = PACKET_CONSTANTS.DATA_PKT;

  byteInc = PACKET_CONSTANTS.DATA_BYTE;

  buffer[byteInc++] = 0; // do not save
  buffer[byteInc++] = 1; // message type
  buffer[byteInc++] = 0; // Message no
  buffer[byteInc++] = scrollCount || 0; // no_times_scroll (0 = continuous, matches .NET)

  // .NET: language_cnt bitmask
  let languageCnt = 0x0; 
  if (engEnabled) languageCnt |= 0x01;  // Bit 0: English
  if (reg1Enabled) languageCnt |= 0x02; // Bit 1: Reg1
  if (reg2Enabled) languageCnt |= 0x04; // Bit 2: Reg2
  buffer[byteInc++] = languageCnt;

  // ========== ENGLISH (route_data[0]) ==========
  if (engEnabled) {
    // Line 1 (English) 
    const line1Data = encodeTextToAscii(line1);
    const line1Len = line1Data.length;

    if (line1Len > 0) {
      const cappedLen = Math.min(line1Len, 32); // MAX_BITMAP_LEN_INT_LINE1_2
      writeBigEndian16(buffer, byteInc, cappedLen);
      byteInc += 2;

      buffer[byteInc++] = 0; // bitmap flag
      
      // Order matches .NET: fontType, position, scrollSpeed
      buffer[byteInc++] = fontType;    
      buffer[byteInc++] = position;    
      buffer[byteInc++] = scrollSpeed;    

      for (let i = 0; i < cappedLen; i++) {
        buffer[byteInc++] = line1Data[i];
      }
    } else {
      buffer[byteInc++] = 0;
      buffer[byteInc++] = 0;
    }

    // Line 2 (English)
    const line2Data = encodeTextToAscii(line2);
    const line2Len = line2Data.length;

    if (line2Len > 0) {
      const cappedLen = Math.min(line2Len, 32);
      writeBigEndian16(buffer, byteInc, cappedLen);
      byteInc += 2;

      buffer[byteInc++] = 0; // bitmap flag
      
      // FIXED BUG: Order matches C# perfectly -> Font, Position, Speed
      buffer[byteInc++] = fontType;
      buffer[byteInc++] = position;
      buffer[byteInc++] = scrollSpeed;

      for (let i = 0; i < cappedLen; i++) {
        buffer[byteInc++] = line2Data[i];
      }
    } else {
      buffer[byteInc++] = 0;
      buffer[byteInc++] = 0;
    }
  } else {
    // English not selected -> Write exactly 4 zero bytes (matches C# else block)
    buffer[byteInc++] = 0;
    buffer[byteInc++] = 0;
    buffer[byteInc++] = 0;
    buffer[byteInc++] = 0;
  }

  // ========== REG1 (route_data[1]) ==========
  if (reg1Enabled && reg1StopName && reg1StopName.length > 0) {
    const reg1Data = encodeTextToBitmap(reg1StopName, reg1Font, reg1Pos, 1, reg1FontName);
    const reg1Len = Math.min(reg1Data.length, 6000); // MAX_BITMAP_LEN_INT_REG

    writeBigEndian16(buffer, byteInc, reg1Len);
    byteInc += 2;

    buffer[byteInc++] = 0; // bitmap flag
    
    // FIXED BUG: Font, Position, Speed
    buffer[byteInc++] = reg1Font;
    buffer[byteInc++] = reg1Pos;
    buffer[byteInc++] = reg1Speed;

    for (let i = 0; i < reg1Len; i++) {
      buffer[byteInc++] = reg1Data[i];
    }
  } else {
    buffer[byteInc++] = 0;
    buffer[byteInc++] = 0;
  }

  // ========== REG2 (route_data[2]) ==========
  if (reg2Enabled && reg2StopName && reg2StopName.length > 0) {
    const reg2Data = encodeTextToBitmap(reg2StopName, reg2Font, reg2Pos, 2, reg2FontName);
    const reg2Len = Math.min(reg2Data.length, 6000); // MAX_BITMAP_LEN_INT_REG

    writeBigEndian16(buffer, byteInc, reg2Len);
    byteInc += 2;

    buffer[byteInc++] = 0; // bitmap flag
    
    // FIXED BUG: Font, Position, Speed
    buffer[byteInc++] = reg2Font;
    buffer[byteInc++] = reg2Pos;
    buffer[byteInc++] = reg2Speed;

    for (let i = 0; i < reg2Len; i++) {
      buffer[byteInc++] = reg2Data[i];
    }
  } else {
    buffer[byteInc++] = 0;
    buffer[byteInc++] = 0;
  }

  // REMOVED: 10 zero-pair loop padding. The C# logic does not include this here.

  // Calculate packet length
  let pktLength = byteInc;

  // Write packet length to bytes (matches .NET: pkt_len_lSB/MSB logic perfectly)
  buffer[PACKET_CONSTANTS.PKT_LEN_LSB_BYTE] = pktLength & 0xFF;
  buffer[PACKET_CONSTANTS.PKT_LEN_MSB_BYTE] = (pktLength >> 8) & 0xFF;

  // Add 2 bytes for CRC (matches .NET: pkt_length += 2)
  pktLength += 2;

  // Compute and write CRC checksum
  computeChecksum(buffer, pktLength);

  return buffer.slice(0, pktLength);
}

/**
 * Get destination address for slogan board type
 */
function getDestAddressForSlogan(boardType) {
  switch (boardType) {
    case PACKET_CONSTANTS.FRONT_BUS_DISPLAY_DEFAULT:
      return PACKET_CONSTANTS.FD_ADDR;
    case PACKET_CONSTANTS.SIDE_BUS_DISPLAY_DEFAULT:
      return PACKET_CONSTANTS.SD_ADDR;
    case PACKET_CONSTANTS.REAR_BUS_DISPLAY_DEFAULT:
      return PACKET_CONSTANTS.RD_ADDR;
    case PACKET_CONSTANTS.INTERNAL_BUS_DISPLAY_DEFAULT:
    case PACKET_CONSTANTS.INTERNAL_PRELOAD_BUS_DISPLAY_DEFAULT:
    case PACKET_CONSTANTS.SPECIALMESSAGES_ALL_BUS_DISPLAY_DEFAULT:
    case PACKET_CONSTANTS.LOCATION_BASED_ADS_BUS_DISPLAY_DEFAULT:
      return PACKET_CONSTANTS.ID_ADDR;
    default:
      return PACKET_CONSTANTS.ID_ADDR;
  }
}

export default {
  PACKET_CONSTANTS,
  generateRoutePacket,
  generateSloganPacket,
  generateCurPacket,
  computeChecksum,
  encodeTextToBitmap,
  encodeTextToAscii,
  getDestAddress,
  defaultFontNames,
  resolveFontConfigByLanguage,
  setFontDefaultsForLanguage,
  getFontInfo,
};