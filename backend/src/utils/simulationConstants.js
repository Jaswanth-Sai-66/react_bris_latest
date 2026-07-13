/**
 * Simulation Constants
 * Ported from clsDefines.cs - shared between backend simulation engine and frontend LED renderer
 */

// Board dimensions (LED matrix columns x rows)
export const BOARD_WIDTHS = {
  front: 144,
  side: 96,
  rear: 144,
  internal: 64,
};

export const BOARD_HEIGHT = 16;

// Display positions (mapped from .NET clsDefines)
export const DISPLAY_POSITION = {
  SCR_FULL: 0,    // Scroll full
  SCR_UPR: 1,     // Scroll upper
  SCR_LOW: 2,     // Scroll lower
  FXD_FULL: 3,    // Fixed full
  FXD_UPR: 4,     // Fixed upper
  FXD_LOW: 5,     // Fixed lower
  ALTER_FULL: 6,  // Alternate full
  ALTER_UPR: 7,   // Alternate upper
  ALTER_LOW: 8,   // Alternate lower
  FLASH_FULL: 9,  // Flash full
  FLASH_UPR: 10,  // Flash upper
  FLASH_LOW: 11,  // Flash lower
};

// Route number positions
export const ROUTE_POSITION = {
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
};

// Via positions
export const VIA_POSITION = {
  VIA_FULL: 0,
  VIA_UPR: 1,
  VIA_LOW: 2,
  VIA_FULL_REVERSE: 4,
  VIA_UPR_REVERSE: 5,
  VIA_LOW_REVERSE: 6,
};

// Internal display positions
export const INTERNAL_POSITION = {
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
};

// Board type constants (matches .NET)
export const BOARD_TYPE = {
  FRONT: 0,
  SIDE: 1,
  REAR: 2,
  INTERNAL: 3,
};

// Board type labels
export const BOARD_TYPE_LABEL = {
  [BOARD_TYPE.FRONT]: 'front',
  [BOARD_TYPE.SIDE]: 'side',
  [BOARD_TYPE.REAR]: 'rear',
  [BOARD_TYPE.INTERNAL]: 'internal',
};

// Font types (matches .NET clsDefines + PacketConstants)
export const FONT_TYPE = {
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
};

// LED rendering constants
export const COL_OFFSET = 8;    // pixels per column
export const ROW_OFFSET = 10;   // pixels per row

// Display modes
export const DISPLAY_MODE = {
  ROUTE: 'route',
  SLOGAN: 'slogan',
  SPECIAL_MESSAGE: 'specialMessage',
  INTERNAL_STOP: 'internalStop',
  LOCATION_ADS: 'locationAds',
};

// Simulation state
export const SIM_STATE = {
  IDLE: 'idle',
  RUNNING: 'running',
  PAUSED: 'paused',
  STOPPED: 'stopped',
};

// Default scroll speeds
export const DEFAULT_SCR_SPEED = 8;
export const MIN_SCR_SPEED = 10;

// Simulation tick interval (ms) - matches .NET timer1.Interval
export const SIM_TICK_INTERVAL = 50;

// Flash delay count
export const FLASH_DELAY_CNT = 10;

// Max buffer width for bitmap data
export const MAX_BUF_WIDTH = 7500;

// Max languages per route
export const MAX_LANG_COUNT = 3;

// Language enable flags
export const ENGLISH_ENABLE = 0x01;
export const REGIONAL1_ENABLE = 0x02;
export const REGIONAL2_ENABLE = 0x04;

// Display section flags (for parsing display packet data)
export const SRC_MODE = {
  ENG_SRC: 1,
  ENG_DES: 2,
  ENG_VIA: 3,
  REG1_SRC: 4,
  REG1_DES: 5,
  REG1_VIA: 6,
  REG2_SRC: 7,
  REG2_DES: 8,
  REG2_VIA: 9,
};

// WebSocket event types
export const WS_EVENT = {
  FRAME_UPDATE: 'frame_update',
  SIM_START: 'sim_start',
  SIM_PAUSE: 'sim_pause',
  SIM_RESUME: 'sim_resume',
  SIM_STOP: 'sim_stop',
  SIM_ERROR: 'sim_error',
  SIM_COMPLETE: 'sim_complete',
};