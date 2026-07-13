/**
 * BRIS Constants
 * Converted from clsDefines.cs
 * Bus Route Information System - Constants and Configuration
 */

// ============================================
// DISPLAY MODES
// ============================================
export const DISPLAY_MODES = {
  FRONT: 0,
  REAR: 1,
  SIDE: 2,
  INTERNAL: 3,
  INTERNAL_PRELOAD: 4
};

// ============================================
// FONT TYPES
// ============================================
export const FONT_TYPES = {
  // Regular fonts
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

  // Full fonts
  FONT_8_REGULAR_FULL: 4,
  FONT_8_BOLD_FULL: 5,
  FONT_9_REGULAR_FULL: 6,
  FONT_9_BOLD_FULL: 7,
  FONT_10_REGULAR_FULL: 8,
  FONT_10_BOLD_FULL: 9,
  FONT_11_REGULAR_FULL: 10,
  FONT_11_BOLD_FULL: 11,
  FONT_12_REGULAR_FULL: 12,
  FONT_12_BOLD_FULL: 13,
  FONT_13_REGULAR_FULL: 14,
  FONT_13_BOLD_FULL: 15,
  FONT_14_REGULAR_FULL: 16,
  FONT_14_BOLD_FULL: 17
};

// ============================================
// SCROLL SPEED CONSTANTS
// ============================================
export const SCROLL_SPEED = {
  MIN: 1,
  MAX: 10,
  DEFAULT: 5,
  DEFAULT_FD_SD_RD: 8,
  SLOW: 3,
  MEDIUM: 5,
  FAST: 8
};

// ============================================
// SCROLL MODES
// ============================================
export const SCROLL_MODES = {
  SCROLL_FIXED_SRC_DES: 6,
  
  // Screen modes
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
  
  // Bottom bit modes
  FLASH_BOTTOM_5_BIT: 12,
  FLASH_BOTTOM_6_BIT: 13,
  FLASH_BOTTOM_7_BIT: 14,
  FLASH_BOTTOM_9_BIT: 15,
  FLASH_BOTTOM_10_BIT: 16,
  FLASH_BOTTOM_11_BIT: 17,
  
  // Up bit modes
  FLASH_UP_5_BIT: 18,
  FLASH_UP_6_BIT: 19,
  FLASH_UP_7_BIT: 20,
  FLASH_UP_9_BIT: 21,
  FLASH_UP_10_BIT: 22,
  FLASH_UP_11_BIT: 23,
  
  // Alternate up modes
  ALT_UP_5_BIT: 24,
  ALT_UP_6_BIT: 25,
  ALT_UP_7_BIT: 26,
  ALT_UP_9_BIT: 27,
  ALT_UP_10_BIT: 28,
  ALT_UP_11_BIT: 29,
  
  // Alternate bottom modes
  ALT_BOTTOM_5_BIT: 30,
  ALT_BOTTOM_6_BIT: 31,
  ALT_BOTTOM_7_BIT: 32,
  ALT_BOTTOM_9_BIT: 33,
  ALT_BOTTOM_10_BIT: 34,
  ALT_BOTTOM_11_BIT: 35,
  
  // Fixed up modes
  FIXED_UP_5_BIT: 36,
  FIXED_UP_6_BIT: 37,
  FIXED_UP_7_BIT: 38,
  FIXED_UP_9_BIT: 39,
  FIXED_UP_10_BIT: 40,
  FIXED_UP_11_BIT: 41,
  
  // Fixed bottom modes
  FIXED_BOTTOM_5_BIT: 42,
  FIXED_BOTTOM_6_BIT: 43,
  FIXED_BOTTOM_7_BIT: 44,
  FIXED_BOTTOM_9_BIT: 45,
  FIXED_BOTTOM_10_BIT: 46,
  FIXED_BOTTOM_11_BIT: 47,
  
  // Scroll up modes
  SCROLL_UP_5_BIT: 48,
  SCROLL_UP_6_BIT: 49,
  SCROLL_UP_7_BIT: 50,
  SCROLL_UP_9_BIT: 51,
  SCROLL_UP_10_BIT: 52,
  SCROLL_UP_11_BIT: 53,
  
  // Scroll bottom modes
  SCROLL_BOTTOM_5_BIT: 54,
  SCROLL_BOTTOM_6_BIT: 55,
  SCROLL_BOTTOM_7_BIT: 56,
  SCROLL_BOTTOM_9_BIT: 57,
  SCROLL_BOTTOM_10_BIT: 58,
  SCROLL_BOTTOM_11_BIT: 59
};

// ============================================
// VIA DISPLAY MODES
// ============================================
export const VIA_MODES = {
  VIA_FULL: 0,
  VIA_UPR: 1,
  VIA_LOW: 2,
  VIA_FULL_REVERSE: 4,
  VIA_UPR_REVERSE: 5,
  VIA_LOW_REVERSE: 6
};

// ============================================
// ROUTE POSITION MODES
// ============================================
export const ROUTE_POSITIONS = {
  // Left position
  ROUTE_LFT_FULL: 0,
  ROUTE_LFT_UPR: 1,
  ROUTE_LFT_LOW: 2,
  ROUTE_LFT_FXD: 3,
  
  // Right position
  ROUTE_RHT_FULL: 4,
  ROUTE_RHT_UPR: 5,
  ROUTE_RHT_LOW: 6,
  ROUTE_RHT_FXD: 7,
  
  // Center position
  ROUTE_CTR_FULL: 8,
  ROUTE_CTR_UPR: 9,
  ROUTE_CTR_LOW: 10,
  ROUTE_CTR_FXD: 11
};

// ============================================
// INTERNAL DISPLAY MODES
// ============================================
export const INTERNAL_DISPLAY_MODES = {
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
  INT_FLASH_BOTTOM_REVERSE: 17
};

// ============================================
// BUFFER SIZES
// ============================================
export const BUFFER_SIZES = {
  MAX_PKT_BUFFER_SIZE: 40000,
  MAX_ROUTE_BITMAP_LEN: 2000,
  MAX_SRC_DES_BITMAP_LEN: 2000,
  MAX_VIA_BITMAP_LEN: 11000,
  MAX_REG_BITMAP_LENGTH: 11000,
  MAX_SLOGAN_BITMAP_LEN: 3000,
  MAX_SLOGANS: 500,
  MAX_NO_STATIONS: 500
};

// ============================================
// PACKET CONSTANTS
// ============================================
export const PACKET = {
  HEADER1: 0xAA,
  HEADER2: 0xCC,
  DATA_PKT: 0x80,
  
  // Packet structure indices
  HEADER_BYTE1: 0,
  HEADER_BYTE2: 1,
  PKT_LEN_MSB_BYTE: 2,
  PKT_LEN_LSB_BYTE: 3,
  SRC_ADDR_BYTE: 4,
  DES_ADDR_BYTE: 5,
  FC_BYTE: 6,
  DATA_BYTE: 7
};

// ============================================
// DEVICE ADDRESSES
// ============================================
export const DEVICE_ADDRESSES = {
  VMU_ADDR: 1,
  FD_ADDR: 2,  // Front Display
  SD_ADDR: 3,  // Side Display
  RD_ADDR: 4,  // Rear Display
  ID_ADDR: 5,  // Internal Display
  GPS_ADDR: 6,
  SD_ART_ADDR: 6,  // Side Art
  ID_ART_ADDR: 7   // Internal Art
};

// ============================================
// DEFAULT VALUES
// ============================================
export const DEFAULTS = {
  MIN_SCR_SPEED: 10,
  DEFAULT_SCR_SPEED_FD_SD_RD: 8,
  DEFAULT_SETTINGS: false,
  BOARD_TYPE: 0,
  ENGLISH_ENABLED: true,
  REG1_ENABLED: true,
  REG2_ENABLED: false
};

// ============================================
// BOARD TYPES
// ============================================
export const BOARD_TYPES = {
  FRONT_DISPLAY: 0,
  REAR_DISPLAY: 1,
  SIDE_DISPLAY: 2,
  INTERNAL_DISPLAY: 3,
  INTERNAL_HALFSCREEN: 1
};

// ============================================
// FONT DEFAULTS
// ============================================
export const FONT_DEFAULTS = {
  INTERNAL_HALFSCREEN: 1,
  INTERNAL_FONT_REGULAR: 0,
  BOLD: 1,
  REGULAR: 0
};

// ============================================
// API CONSTANTS
// ============================================
export const API = {
  VERSION: 'v1',
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
  JWT_EXPIRY: '7d',
  JWT_REFRESH_EXPIRY: '30d'
};

// ============================================
// VALIDATION PATTERNS
// ============================================
export const VALIDATION = {
  ROUTE_NAME_PATTERN: /^[a-zA-Z0-9\s\-_]{1,100}$/,
  STATION_ID_PATTERN: /^[a-zA-Z0-9\-_]{1,50}$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_PATTERN: /^\+?[\d\s\-()]{10,20}$/,
  LATITUDE_PATTERN: /^-?([1-8]?\d(\.\d+)?|90(\.0+)?)$/,
  LONGITUDE_PATTERN: /^-?((1[0-7]\d|0?\d{1,2})(\.\d+)?|180(\.0+)?)$/
};

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  // General errors
  GENERAL_ERROR: 'GENERAL_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  
  // Authentication errors
  AUTH_ERROR: 'AUTH_ERROR',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  UNAUTHORIZED: 'UNAUTHORIZED',
  
  // Database errors
  DB_ERROR: 'DB_ERROR',
  DB_CONNECTION_ERROR: 'DB_CONNECTION_ERROR',
  
  // Hardware errors
  HARDWARE_ERROR: 'HARDWARE_ERROR',
  PACKET_FORMAT_ERROR: 'PACKET_FORMAT_ERROR',
  BITMAP_GENERATION_ERROR: 'BITMAP_GENERATION_ERROR'
};

// ============================================
// SUCCESS CODES
// ============================================
export const SUCCESS_CODES = {
  CREATED: 'CREATED',
  UPDATED: 'UPDATED',
  DELETED: 'DELETED',
  SUCCESS: 'SUCCESS'
};

// ============================================
// EXPORT ALL
// ============================================
export default {
  DISPLAY_MODES,
  FONT_TYPES,
  SCROLL_MODES,
  VIA_MODES,
  ROUTE_POSITIONS,
  INTERNAL_DISPLAY_MODES,
  BUFFER_SIZES,
  PACKET,
  DEVICE_ADDRESSES,
  DEFAULTS,
  BOARD_TYPES,
  FONT_DEFAULTS,
  API,
  VALIDATION,
  ERROR_CODES,
  SUCCESS_CODES
};