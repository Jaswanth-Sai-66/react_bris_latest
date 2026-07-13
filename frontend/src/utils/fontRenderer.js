/**
 * Font Renderer Utility
 * Converts text to LED display column data matching .NET clsDisplayFont behavior.
 *
 * Font data format:
 * - Each character has `width` columns
 * - Each column = 1 byte where bits represent pixel rows
 * - Byte bit 7 = row 0 (top), bit 0 = row 7 (bottom of top half)
 * - MSB (bit 7) maps to the TOP pixel of each 8-row half
 * - For 16-row fonts, each column byte encodes top 8 rows (rows 0-7)
 * - The .NET font data uses 2 bytes per column for Full-height fonts:
 *   byte[0] = top 8 rows (rows 0-7), byte[1] = bottom 8 rows (rows 8-15)
 */

import { getCharBitmap, getCharWidth, FONT_TABLES } from './fontBitmaps';
export { getCharWidth };

/**
 * Display constants matching .NET
 */
const DISPLAY_WIDTHS = {
  front: 144,
  side: 96,
  rear: 144,
  internal: 64,
};

const FULL_SCREEN = 16;
const HALF_SCREEN = 8;

/**
 * Get font row height (number of pixel rows for this font type)
 */
export function getFontRowHeight(fontType) {
  if (fontType === 0 || fontType === 1) return 16; // FONT_16_REGULAR, FONT_16_BOLD
  if (fontType === 2 || fontType === 3) return 8;  // FONT_8_REGULAR, FONT_8_BOLD
  if (fontType === 4 || fontType === 5) return 8;  // FONT_8_REGULAR_FULL, FONT_8_BOLD_FULL
  if (fontType === 6 || fontType === 7) return 9;  // FONT_9_REGULAR_FULL, FONT_9_BOLD_FULL
  if (fontType === 8 || fontType === 9) return 10; // FONT_10_REGULAR_FULL, FONT_10_BOLD_FULL
  if (fontType === 10 || fontType === 11) return 11; // FONT_11_REGULAR_FULL, FONT_11_BOLD_FULL
  if (fontType === 12 || fontType === 13) return 12; // FONT_12_REGULAR_FULL, FONT_12_BOLD_FULL
  if (fontType === 14 || fontType === 15) return 13; // FONT_13_REGULAR_FULL, FONT_13_BOLD_FULL
  if (fontType === 16 || fontType === 17) return 14; // FONT_14_REGULAR_FULL, FONT_14_BOLD_FULL
  return 8;
}

/**
 * Check if font is 16-row (uses 2 bytes per column)
 */
function is16RowFont(fontType) {
  return fontType === 0 || fontType === 1;
}

/**
 * Get character bitmap columns from font data.
 * 
 * Font data format:
 * - 16-row fonts (FONT_16 types): 2 bytes per column packed sequentially
 *   data[offset + 2*i] = top 8 rows, data[offset + 2*i + 1] = bottom 8 rows
 * - 8-row and smaller fonts: 1 byte per column
 *   data[offset + i] = top rows only
 */
export function getCharColumns(charCode, fontType) {
  const width = getCharWidth(charCode, fontType);
  if (width === 0) return [];
  
  const columns = [];
  const table = FONT_TABLES[fontType];
  const offset = table.offsets[charCode - 32];
  const data = table.data;
  const bpc = table.bytesPerColumn || 1;
  
  // Read bpc bytes per column. For Full fonts (bpc=2), each column
  // has top byte + bottom byte. For Half fonts (bpc=1), only top byte.
  for (let i = 0; i < width; i++) {
    const top = data[offset + i * bpc];
    const bottom = bpc >= 2 ? data[offset + i * bpc + 1] : 0x00;
    columns.push({ top, bottom });
  }
  
  return columns;
}

/**
 * Convert text to display columns (array of {top, bottom} for each display column position)
 * @param {string} text - Text to render
 * @param {number} fontType - Font type (0-17)
 * @param {number} displayWidth - Display width in columns (144, 96, 144, or 64)
 * @param {number} scrollOffset - Current scroll offset in columns
 * @returns {Array<{top: number, bottom: number}>} Array of displayWidth columns
 */
export function textToDisplayColumns(text, fontType, displayWidth, scrollOffset = 0) {
  const columns = new Array(displayWidth).fill(null).map(() => ({ top: 0x00, bottom: 0x00 }));
  
  if (!text || text.length === 0) return columns;
  
  // Build complete text bitmap
  let textBitmap = [];
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    if (charCode >= 32 && charCode <= 127) {
      const charCols = getCharColumns(charCode, fontType);
      textBitmap = textBitmap.concat(charCols);
    } else {
      // Unknown character - render as space
      const spaceCols = getCharColumns(32, fontType);
      textBitmap = textBitmap.concat(spaceCols);
    }
  }
  
  if (textBitmap.length === 0) return columns;
  
  // Right-to-left scrolling: display window moves through textBitmap
  // offset=0 shows end of text (text off-screen right), offset=textWidth shows start
  for (let col = 0; col < displayWidth; col++) {
    const textCol = scrollOffset + col;
    if (textCol >= 0 && textCol < textBitmap.length) {
      columns[col] = { ...textBitmap[textCol] };
    }
  }
  
  return columns;
}

/**
 * Calculate total width of text in columns
 */
export function getTextWidth(text, fontType) {
  let width = 0;
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    width += getCharWidth(charCode, fontType);
  }
  return width;
}

/**
 * Convert display columns to pixel grid for LEDMatrixDisplay
 * Each column's top byte = bits for rows 0-7 (row 0 = top, row 7 = bottom of top half)
 * Each column's bottom byte = bits for rows 8-15 (row 8 = top of bottom half, row 15 = bottom)
 * LSB (bit 0) = top row, MSB (bit 7) = bottom row of that half
 * This matches .NET BitArray behavior: bit 0 → index 0 → row 0 (top)
 *
 * @param {Array<{top, bottom}>} columns - Display columns
 * @returns {boolean[][]} 16 rows x displayWidth columns grid (true = LED on)
 */
export function columnsToPixelGrid(columns) {
  const displayWidth = columns.length;
  const grid = Array.from({ length: FULL_SCREEN }, () => new Array(displayWidth).fill(false));
  
  for (let col = 0; col < displayWidth; col++) {
    const { top, bottom } = columns[col];
    
    // Top half (rows 0-7): bit 0 = row 0 (top), bit 1 = row 1, ..., bit 7 = row 7
    // LSB (bit 0) maps to top pixel, matching .NET BitArray behavior
    for (let row = 0; row < HALF_SCREEN; row++) {
      grid[row][col] = (top & (1 << row)) !== 0;
    }
    
    // Bottom half (rows 8-15): bit 0 = row 8 (top of bottom half), bit 7 = row 15 (bottom)
    for (let row = 0; row < HALF_SCREEN; row++) {
      grid[HALF_SCREEN + row][col] = (bottom & (1 << row)) !== 0;
    }
  }
  
  return grid;
}

/**
 * Build route display data matching .NET send_data_to_display()
 * Route data shows route number at top position, source/dest/via at info position
 * 
 * @param {Object} routeData - Route information
 * @param {Object} displayConfig - Display configuration
 * @param {number} scrollCount - Current scroll position
 * @param {number} displayType - Display type (front, side, rear, internal)
 */
export function buildRouteDisplay(routeData, displayConfig, scrollCount, displayType = 'front') {
  const displayWidth = DISPLAY_WIDTHS[displayType] || 144;
  
  const {
    routeNumber = '',
    sourceName = '',
    destinationName = '',
    viaName = '',
    topPosition = 0,
    topFont = 0,
    topSpeed = 1,
    infoPosition = 0,
    infoFont = 0,
    infoSpeed = 1,
  } = displayConfig;
  
  // Top row: Route number with scroll (enters from RIGHT, scrolls LEFT)
  // Start with text off-screen to the right, scroll it left across the display
  const routeText = String(routeNumber).toUpperCase();
  const routeWidth = getTextWidth(routeText, topFont);
  const routeScrollRange = Math.max(1, routeWidth + displayWidth);
  // scrollOffset goes from displayWidth (text off right) to -routeWidth (text off left)
  const routeScroll = displayWidth - (scrollCount * topSpeed) % routeScrollRange;
  
  // Info row: Source/Destination/Via cycling (enters from RIGHT, scrolls LEFT)
  // .NET cycles: source -> destination -> via -> source...
  const infoTexts = [sourceName.toUpperCase(), destinationName.toUpperCase(), viaName.toUpperCase()];
  const infoPhase = Math.floor(scrollCount / 300) % 3; // Switch every 300 ticks
  const infoText = infoTexts[infoPhase] || '';
  const infoWidth = getTextWidth(infoText, infoFont);
  const infoScrollRange = Math.max(1, infoWidth + displayWidth);
  // scrollOffset goes from displayWidth (text off right) to -infoWidth (text off left)
  const infoScroll = displayWidth - (scrollCount * infoSpeed) % infoScrollRange;
  
  const columns = new Array(displayWidth).fill(null).map(() => ({ top: 0x00, bottom: 0x00 }));
  
  // Render route number at top position (rows 0-7 typically)
  const routeCols = textToDisplayColumns(routeText, topFont, displayWidth, routeScroll);
  for (let col = 0; col < displayWidth; col++) {
    // Route data goes to top portion (rows 0-7)
    if (routeCols[col] && (routeCols[col].top !== 0 || routeCols[col].bottom !== 0)) {
      // Shift to topPosition row if needed
      if (topPosition === 0) {
        columns[col].top = routeCols[col].top;
      }
    }
  }
  
  // Render info text at info position (rows 8-15 typically)
  const infoCols = textToDisplayColumns(infoText, infoFont, displayWidth, infoScroll);
  for (let col = 0; col < displayWidth; col++) {
    if (infoCols[col]) {
      if (infoPosition === 8) {
        columns[col].bottom = infoCols[col].top; // Info uses bottom half
      } else if (infoPosition === 0) {
        columns[col].top |= infoCols[col].top;
        columns[col].bottom |= infoCols[col].bottom;
      }
    }
  }
  
  return {
    columns,
    routeText,
    infoText,
    infoPhase,
    routeScroll,
    infoScroll,
  };
}

/**
 * Build a single continuous bitmap from multiple text segments with gaps.
 * Matches .NET approach: load all text into one buffer, then shift buffer each tick.
 *
 * @param {Array<{text: string, font: number}>} infoTexts - Array of text/font pairs
 * @param {number} gap - Blank column gap between consecutive texts
 * @returns {{bitmap: Array<{top, bottom}>, totalWidth: number}}
 */
export function buildCombinedTextBitmap(infoTexts, gap = 20) {
  let bitmap = [];
  for (let i = 0; i < infoTexts.length; i++) {
    const { text, font } = infoTexts[i];
    for (let j = 0; j < text.length; j++) {
      const charCode = text.charCodeAt(j);
      if (charCode >= 32 && charCode <= 127) {
        bitmap = bitmap.concat(getCharColumns(charCode, font));
      } else {
        bitmap = bitmap.concat(getCharColumns(32, font));
      }
    }
    // Add gap between texts (but not after the last one)
    if (i < infoTexts.length - 1 && gap > 0) {
      for (let g = 0; g < gap; g++) {
        bitmap.push({ top: 0x00, bottom: 0x00 });
      }
    }
  }
  return { bitmap, totalWidth: bitmap.length };
}

/**
 * Extract a display-width window from a pre-built bitmap at the given scroll offset.
 * Does NOT wrap - out-of-bounds indices return blank columns.
 * The caller (Simulation.jsx) handles seamless looping via scroll range calculation.
 *
 * @param {Array<{top, bottom}>} bitmap - Pre-built continuous bitmap
 * @param {number} displayWidth - Number of columns to extract
 * @param {number} scrollOffset - Starting column index in bitmap (can be negative)
 * @returns {Array<{top, bottom}>} Array of displayWidth columns
 */
export function bitmapToDisplayColumns(bitmap, displayWidth, scrollOffset) {
  const columns = new Array(displayWidth).fill(null).map(() => ({ top: 0x00, bottom: 0x00 }));
  if (!bitmap || bitmap.length === 0) return columns;

  const bmLen = bitmap.length;
  for (let col = 0; col < displayWidth; col++) {
    const bmIdx = scrollOffset + col;
    // Only read within bitmap bounds; out-of-bounds = blank column
    if (bmIdx >= 0 && bmIdx < bmLen) {
      columns[col] = { ...bitmap[bmIdx] };
    }
  }
  return columns;
}

export { DISPLAY_WIDTHS, FULL_SCREEN, HALF_SCREEN };
