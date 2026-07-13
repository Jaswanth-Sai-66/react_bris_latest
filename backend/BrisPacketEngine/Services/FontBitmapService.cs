using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using BrisPacketEngine.Data;

namespace BrisPacketEngine.Services
{
    /// <summary>
    /// Matches original frmBusProject.cs:RegLangFont struct (line 521-540).
    /// Stores font configuration per language index for bitmap rendering.
    /// </summary>
    public struct RegLangFont
    {
        public string full_bold_font;
        public string full_reg_font;
        public string half_bold_font;
        public string half_reg_font;
        public int full_bold_size;
        public int full_reg_size;
        public int half_bold_size;
        public int half_reg_size;
        public int full_bold_height;
        public int full_reg_height;
        public int half_bold_height;
        public int half_reg_height;
        public bool own_font;
    }

    public static class FontBitmapService
    {
        private static readonly object _gdiLock = new object();

        /// <summary>
        /// Original font_names[] array from frmBusProject.cs:1471-1515.
        /// Index 0 = own_font (ASCII), 1 = Reg1, 2 = Reg2.
        /// </summary>
        private static readonly RegLangFont[] _fontNames = new RegLangFont[3];

        /// <summary>
        /// Set all font names for a language at once (from font_names[] struct).
        /// Called from PacketBuilder.SetRegionalFontsForExport.
        /// Sets BOTH _fontNames[] (size 3) and FontNames[] (size 20) arrays.
        /// </summary>
        internal static void SetFontNamesForLanguage(int languageNo, RegLangFont fontInfo)
        {
            // Set _fontNames[] (used by BitmapGenerate)
            if (languageNo >= 0 && languageNo < _fontNames.Length)
                _fontNames[languageNo] = fontInfo;

            // Set FontNames[] (used by BitmapGenerateOriginal)
            if (languageNo >= 0 && languageNo < FontNames.Length)
            {
                FontNames[languageNo].full_bold_font = fontInfo.full_bold_font;
                FontNames[languageNo].full_reg_font = fontInfo.full_reg_font;
                FontNames[languageNo].half_bold_font = fontInfo.half_bold_font;
                FontNames[languageNo].half_reg_font = fontInfo.half_reg_font;
                FontNames[languageNo].full_bold_size = fontInfo.full_bold_size;
                FontNames[languageNo].full_reg_size = fontInfo.full_reg_size;
                FontNames[languageNo].half_bold_size = fontInfo.half_bold_size;
                FontNames[languageNo].half_reg_size = fontInfo.half_reg_size;
                FontNames[languageNo].full_bold_height = fontInfo.full_bold_height;
                FontNames[languageNo].full_reg_height = fontInfo.full_reg_height;
                FontNames[languageNo].half_bold_height = fontInfo.half_bold_height;
                FontNames[languageNo].half_reg_height = fontInfo.half_reg_height;
                FontNames[languageNo].own_font = fontInfo.own_font;
            }
        }

        /// <summary>
        /// Get character bitmap data for a given character code and font type.
        /// ASCII characters use embedded font bitmaps.
        /// Non-ASCII characters use GDI+ rendering with regional fonts.
        /// </summary>
        public static byte[]? GetCharBitmap(int charCode, byte fontType)
        {
            // ASCII characters: use embedded font bitmaps
            if (charCode >= 0x20 && charCode <= 0x7F)
                return GetCharBitmapAscii(charCode, fontType);

            // Non-ASCII characters: use GDI+ rendering
            return GetCharBitmapGdi(charCode, fontType);
        }

        private static byte[]? GetCharBitmapAscii(int charCode, byte fontType)
        {
            int index = charCode - 0x20;
            int width = GetFontWidth(fontType, index);
            if (width == 0) return null;

            int offset = GetFontOffset(fontType, index);
            byte[] data = GetFontData(fontType);

            if (offset < 0 || offset + width * 2 > data.Length)
                return null;

            var result = new byte[width * 2];
            Array.Copy(data, offset, result, 0, width * 2);
            return result;
        }

        /// <summary>
        /// Render a non-ASCII character using GDI+ and convert to LED bitmap format.
        /// Used as fallback for individual character extraction.
        /// </summary>
        private static byte[]? GetCharBitmapGdi(int charCode, byte fontType)
        {
            if (charCode < 0) return null;

            try
            {
                char ch = (char)charCode;
                string text = ch.ToString();

                // Determine height and font settings based on fontType
                int height = (fontType <= 1) ? 16 : 8;
                bool bold = (fontType == 1 || fontType == 3);
                int fontSize = (height == 16) ? 12 : 8;

                // Get regional font name for the character
                string fontName = GetRegionalFontName(charCode);

                // Estimate character width (in pixels)
                int estimatedWidth = (height == 16) ? 16 : 12;

                // Create bitmap - render the character in a small bitmap
                int bitmapWidth = estimatedWidth + 2;
                int bitmapHeight = height + 8; // Match original: lines + 8

                lock (_gdiLock)
                {
                    using (Bitmap bmp = new Bitmap(bitmapWidth, bitmapHeight, PixelFormat.Format32bppArgb))
                    using (Graphics g = Graphics.FromImage(bmp))
                    {
                        g.Clear(Color.Black);
                        g.CompositingQuality = CompositingQuality.HighQuality;
                        g.TextRenderingHint = TextRenderingHint.SingleBitPerPixelGridFit;
                        g.SmoothingMode = SmoothingMode.HighQuality;

                        using (Font font = new Font(fontName, fontSize, bold ? FontStyle.Bold : FontStyle.Regular, GraphicsUnit.Point))
                        using (Brush brush = new SolidBrush(Color.Red))
                        {
                            // Draw at (0, 0) matching original's left-aligned position
                            g.DrawString(text, font, brush, 0, 0);
                        }

                        // Convert bitmap to LED format
                        return ExtractFullTextBitmapBytes(bmp, height, bitmapWidth);
                    }
                }
            }
            catch
            {
                // If GDI+ fails, return space bitmap as fallback
                return GetCharBitmapAscii(0x20, fontType);
            }
        }

        /// <summary>
        /// Render the entire text string as one bitmap and extract LED data.
        /// EXACT PORT of original frmBusProject.cs:bitmap_generate.
        /// Key: message + " " (trailing space), font_names[] lookup, exact pixel scan.
        /// </summary>
        private static byte[] BitmapGenerate(byte fontType, string text, string regFontName, int languageNo)
        {
            if (string.IsNullOrEmpty(text)) return new byte[0];

            // Validate font can render the text's script; substitute if needed
            regFontName = ValidateFontForText(text, regFontName);

            // Ensure diagnostic directory exists
            string diagDir = System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "debug_bitmaps");
            if (!System.IO.Directory.Exists(diagDir))
                System.IO.Directory.CreateDirectory(diagDir);

            try
            {
                // Original: message = message + " "; (frmBusProject.cs:1234)
                string message = text + " ";

                // Original: lines determination (1226-1232)
                int lines = (fontType <= 1) ? 16 : 8;
                bool bold = (fontType == 1 || fontType == 3);

                // Original: font_size & YPos from font_names[language_no] (1313-1341)
                int fontSize, yPos;
                if (languageNo >= 0 && languageNo < _fontNames.Length)
                {
                    if (lines == 16)
                    {
                        fontSize = bold ? _fontNames[languageNo].full_bold_size : _fontNames[languageNo].full_reg_size;
                        yPos = bold ? _fontNames[languageNo].full_bold_height : _fontNames[languageNo].full_reg_height;
                    }
                    else
                    {
                        fontSize = bold ? _fontNames[languageNo].half_bold_size : _fontNames[languageNo].half_reg_size;
                        yPos = bold ? _fontNames[languageNo].half_bold_height : _fontNames[languageNo].half_reg_height;
                    }
                }
                else
                {
                    fontSize = (lines == 16) ? 12 : 8;
                    yPos = 0;
                }

                // Original: no_columns = font_size * message.Length (1342)
                int noColumns = fontSize * message.Length;

                // Original: DisplayFont creation (1346-1349)
                FontStyle fontStyle = (fontType == 0 || fontType == 2) ? FontStyle.Regular : FontStyle.Bold;

                // Original: no_columns = no_columns + 30 (1353)
                noColumns = noColumns + 30;

                // Original: BMP = new Bitmap(no_columns, lines + 8) (1355)
                int bitmapHeight = lines + 8;

                lock (_gdiLock)
                {
                    using (Bitmap bmp = new Bitmap(noColumns, bitmapHeight, PixelFormat.Format32bppArgb))
                    using (Graphics bmpGraphics = Graphics.FromImage(bmp))
                    {
                        // Original GDI+ settings (1360-1366)
                        bmpGraphics.Clear(Color.Black);
                        bmpGraphics.CompositingQuality = CompositingQuality.HighQuality;
                        bmpGraphics.TextRenderingHint = TextRenderingHint.SingleBitPerPixelGridFit;
                        bmpGraphics.SmoothingMode = SmoothingMode.HighQuality;

                        using (Font displayFont = new Font(regFontName, fontSize, fontStyle, GraphicsUnit.Point))
                        {
                            // Original: DrawString(message, DisplayFont, Brushes.Red, positionX, positionY) (1375)
                            bmpGraphics.DrawString(message, displayFont, Brushes.Red, 0, yPos);
                        }

                        // === DIAGNOSTIC: Save intermediate bitmap for visual comparison ===
                        try
                        {
                            string safeMsg = System.Text.RegularExpressions.Regex.Replace(message, @"[^\w\-\s]", "_").Trim();
                            string diagFile = System.IO.Path.Combine(diagDir,
                                $"bitmap_gen_lang{languageNo}_ft{fontType}_{safeMsg.Substring(0, Math.Min(30, safeMsg.Length))}.png");
                            bmp.Save(diagFile, ImageFormat.Png);
                            Console.WriteLine($"[BitmapGenerate] DIAG bitmap saved: {diagFile}");
                        }
                        catch (Exception diagEx)
                        {
                            Console.WriteLine($"[BitmapGenerate] DIAG save failed: {diagEx.Message}");
                        }

                        // Original: reg_bit_map = new byte[no_columns * 2 + 30] (1412)
                        byte[] regBitMap = new byte[noColumns * 2 + 30];

                        int byteIndex = 0;
                        byte bitIndex = 0;
                        byte temp;

                        // Original pixel scan + bit packing (1414-1436)
                        for (int i = 0; i < noColumns; i++)
                        {
                            for (int j = 0; j < lines; j++)
                            {
                                temp = 0;
                                if (i < bmp.Width && j < bmp.Height)
                                {
                                    Color c = bmp.GetPixel(i, j);
                                    if (c.R == 255)
                                    {
                                        temp = (byte)(1 << bitIndex);
                                    }
                                }
                                regBitMap[byteIndex] |= temp;
                                bitIndex++;
                                if (bitIndex > 7)
                                {
                                    bitIndex = 0;
                                    byteIndex++;
                                }
                            }
                        }

                        // Original trailing zero trim (1437-1445)
                        int trimIdx = regBitMap.Length;
                        while (trimIdx > 0)
                        {
                            if (regBitMap[trimIdx - 1] != 0)
                                break;
                            trimIdx = trimIdx - 1;
                        }

                        // Original: i = i + 1; even-length enforcement (1446-1456)
                        trimIdx = trimIdx + 1;
                        regBitMap[trimIdx] = 0;
                        int bitmapLength;
                        if (trimIdx % 2 == 0)
                        {
                            bitmapLength = trimIdx;
                        }
                        else
                        {
                            regBitMap[trimIdx + 1] = 0;
                            bitmapLength = trimIdx + 1;
                        }

                        var trimmed = new byte[bitmapLength];
                        Array.Copy(regBitMap, trimmed, bitmapLength);
                        return trimmed;
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"BitmapGenerate error: {ex.StackTrace}");
                return new byte[0];
            }
        }

        /// <summary>
        /// Render the entire text string as one bitmap and extract LED data.
        /// Fallback for non-font_names[] text (auto-detect font).
        /// </summary>
        private static byte[] RenderFullTextBitmap(string text, byte fontType)
        {
            if (string.IsNullOrEmpty(text)) return new byte[0];

            // Determine height and font settings based on fontType
            int lines = (fontType <= 1) ? 16 : 8;
            bool bold = (fontType == 1 || fontType == 3);
            int fontSize = (lines == 16) ? 12 : 8;

            // Determine the regional font by scanning for the first non-ASCII character
            string fontName = "Microsoft Sans Serif"; // default for ASCII/mixed
            for (int i = 0; i < text.Length; i++)
            {
                int charCode = text[i];
                if (charCode > 0x7F)
                {
                    fontName = GetRegionalFontName(charCode);
                    break;
                }
            }

            // Match original bitmap dimensions: no_columns = font_size * message.Length + 30
            int noColumns = fontSize * text.Length + 30;
            int bitmapHeight = lines + 8;

            // Y position matches original (0 for full_bold, 0 for half_bold)
            int yPos = 0;

            lock (_gdiLock)
            {
                using (Bitmap bmp = new Bitmap(noColumns, bitmapHeight, PixelFormat.Format32bppArgb))
                using (Graphics g = Graphics.FromImage(bmp))
                {
                    g.Clear(Color.Black);
                    g.CompositingQuality = CompositingQuality.HighQuality;
                    g.TextRenderingHint = TextRenderingHint.SingleBitPerPixelGridFit;
                    g.SmoothingMode = SmoothingMode.HighQuality;

                    using (Font font = new Font(fontName, fontSize, bold ? FontStyle.Bold : FontStyle.Regular, GraphicsUnit.Point))
                    using (Brush brush = new SolidBrush(Color.Red))
                    {
                        // Draw entire string at once (preserves kerning/spacing)
                        // Original: DrawString(message, font, Brushes.Red, positionX, positionY)
                        g.DrawString(text, font, brush, 0, yPos);
                    }

                    // Scan column-by-column, row-by-row (no content cropping)
                    return ExtractFullTextBitmapBytes(bmp, lines, noColumns);
                }
            }
        }

        /// <summary>
        /// Extract LED bitmap bytes from a GDI+ rendered bitmap.
        /// Scans the full bitmap width x height column-by-column (no cropping).
        /// Format: 2 bytes per column for 16-row, 1 byte for 8-row (but always even-length).
        /// Matches original's pixel scanning: BMP.GetPixel(i, j).R == 255 (Red brush).
        /// </summary>
        private static byte[] ExtractFullTextBitmapBytes(Bitmap bmp, int lines, int scanWidth)
        {
            // reg_bit_map = new byte[no_columns * 2] in original (2 bytes max per column)
            // For 8 rows: 1 byte per column; for 16 rows: 2 bytes per column
            int bytesPerColumn = (lines + 7) / 8; // 1 for 8 rows, 2 for 16 rows
            int totalBytes = scanWidth * bytesPerColumn;
            byte[] regBitMap = new byte[totalBytes];

            // Scan column-by-column, row-by-row (matches original loop order)
            int byteIndex = 0;
            int bitIndex = 0;

            for (int i = 0; i < scanWidth; i++)
            {
                for (int j = 0; j < lines; j++)
                {
                    // Original: BMP.GetPixel(i, j).R == 255 (exact match, uses Red brush)
                    bool pixelOn = false;
                    if (i < bmp.Width && j < bmp.Height)
                    {
                        Color c = bmp.GetPixel(i, j);
                        pixelOn = (c.R == 255);
                    }

                    if (pixelOn)
                    {
                        regBitMap[byteIndex] |= (byte)(1 << bitIndex);
                    }

                    bitIndex++;
                    if (bitIndex > 7)
                    {
                        bitIndex = 0;
                        byteIndex++;
                    }
                }
            }

            // Trim trailing zeros (matches original behavior)
            int trimEnd = regBitMap.Length;
            while (trimEnd > 0)
            {
                if (regBitMap[trimEnd - 1] != 0)
                    break;
                trimEnd--;
            }

            // Ensure even length (matches original)
            if (trimEnd % 2 != 0)
                trimEnd++;

            // Extract the result
            var result = new byte[trimEnd];
            Array.Copy(regBitMap, result, trimEnd);
            return result;
        }

        /// <summary>
        /// Extract LED bitmap bytes from a GDI+ rendered Bitmap (legacy per-character version).
        /// Format: 2 bytes per column, top 8 bits = byte1, bottom 8 bits = byte2.
        /// Trailing empty columns are removed.
        /// </summary>
        private static byte[]? ExtractBitmapBytes(Bitmap bmp, int targetHeight)
        {
            // Find the actual bounds of rendered content
            int minX = bmp.Width, maxX = 0, minY = bmp.Height, maxY = 0;
            bool found = false;

            for (int x = 0; x < bmp.Width; x++)
            {
                for (int y = 0; y < bmp.Height; y++)
                {
                    Color c = bmp.GetPixel(x, y);
                    if (c.R > 128) // white pixel = on
                    {
                        if (!found) { minX = maxX = x; minY = maxY = y; found = true; }
                        else
                        {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
            }

            if (!found) return new byte[0];

            int colCount = maxX - minX + 1;
            if (colCount <= 0) return new byte[0];

            // Calculate how many 2-byte columns we need
            int startRow = Math.Max(0, minY);
            int endRow = Math.Min(bmp.Height - 1, Math.Min(minY + targetHeight - 1, maxY));
            int effectiveHeight = endRow - startRow + 1;
            int twoByteCols = (effectiveHeight + 7) / 8; // round up to 8-bit groups
            if (twoByteCols > 2) twoByteCols = 2; // max 16 rows

            var result = new List<byte>();

            for (int col = 0; col < colCount; col++)
            {
                byte[] colBytes = new byte[twoByteCols];
                bool hasPixel = false;

                for (int b = 0; b < twoByteCols; b++)
                {
                    byte bVal = 0;
                    int rowStart = startRow + b * 8;
                    for (int bit = 0; bit < 8; bit++)
                    {
                        int y = rowStart + bit;
                        if (y >= 0 && y < bmp.Height)
                        {
                            Color c = bmp.GetPixel(minX + col, y);
                            if (c.R > 128)
                            {
                                bVal |= (byte)(1 << bit);
                                hasPixel = true;
                            }
                        }
                    }
                    colBytes[b] = bVal;
                }

                if (hasPixel)
                {
                    result.AddRange(colBytes);
                }
                else if (result.Count > 0)
                {
                    // Add padding byte for even length, then stop
                    for (int b = 0; b < twoByteCols; b++)
                        result.Add(0);
                    break;
                }
            }

            return result.ToArray();
        }

        /// <summary>
        /// Get the appropriate Windows font for a given Unicode character.
        /// Matches the fonts used by the .NET desktop BRIS app.
        /// </summary>
        private static string GetRegionalFontName(int charCode)
        {
            // Devanagari (Hindi, Marathi, Nepali)
            if (charCode >= 0x0900 && charCode <= 0x097F)
                return "Mangal";           // Hindi/Devanagari

            // Bengali (Bengali, Assamese)
            if (charCode >= 0x0980 && charCode <= 0x09FF)
                return "Vrinda";           // Bengali

            // Telugu
            if (charCode >= 0x0C00 && charCode <= 0x0C7F)
                return "Gautami";          // Telugu

            // Gujarati
            if (charCode >= 0x0A80 && charCode <= 0x0AFF)
                return "Shruti";           // Gujarati

            // Kannada
            if (charCode >= 0x0C80 && charCode <= 0x0CFF)
                return "Noto Sans Kannada"; // Kannada

            // Gurmukhi (Punjabi)
            if (charCode >= 0x0A00 && charCode <= 0x0A7F)
                return "Raavi";            // Gurmukhi

            // Tamil
            if (charCode >= 0x0B80 && charCode <= 0x0BFF)
                return "Noto Sans Tamil";

            // General Unicode fallback
            return "Arial Unicode MS";
        }

        /// <summary>
        /// Validate that the configured font can render the text's script.
        /// If the font doesn't support the Unicode range of characters in the text,
        /// substitute with the appropriate regional font.
        /// This fixes bitmap mismatch caused by Garamond (no Devanagari support) being
        /// used for Hindi text — the old .NET Framework had different font fallback behavior.
        /// </summary>
        private static string ValidateFontForText(string text, string configuredFont)
        {
            if (string.IsNullOrEmpty(text)) return configuredFont;

            // Scan text for the dominant regional font needed
            string? regionalFont = null;
            int regionalCount = 0;

            foreach (char ch in text)
            {
                int charCode = (int)ch;
                if (charCode > 0x7F) // Non-ASCII
                {
                    string neededFont = GetRegionalFontName(charCode);
                    if (neededFont != "Arial Unicode MS" && neededFont != configuredFont)
                    {
                        // This character needs a different font than what's configured
                        if (regionalFont == null)
                        {
                            regionalFont = neededFont;
                            regionalCount = 1;
                        }
                        else if (neededFont == regionalFont)
                        {
                            regionalCount++;
                        }
                        else
                        {
                            // Mixed regional scripts — keep the dominant one
                            regionalCount++;
                        }
                    }
                }
            }

            // If regional characters were found that the configured font can't render, substitute
            if (regionalFont != null && regionalCount > 0)
            {
                Console.WriteLine($"[FontBitmapService] Font substitution: \"{configuredFont}\" -> \"{regionalFont}\" " +
                    $"(text contains {regionalCount} chars needing {regionalFont})");
                return regionalFont;
            }

            return configuredFont;
        }

        private static int GetFontWidth(byte fontType, int index)
        {
            var widths = GetFontWidths(fontType);
            return index >= 0 && index < widths.Length ? widths[index] : 0;
        }

        private static int GetFontOffset(byte fontType, int index)
        {
            var offsets = GetFontOffsets(fontType);
            return index >= 0 && index < offsets.Length ? offsets[index] : -1;
        }

        private static byte[] GetFontData(byte fontType)
        {
            return fontType switch
            {
                0 => Data.FontBitmaps.FONT_16_REGULAR_data,   // FONT_16_REGULAR
                1 => Data.FontBitmaps.FONT_16_BOLD_data,       // FONT_16_BOLD
                2 => Data.FontBitmaps.FONT_8_REGULAR_data,     // FONT_8_REGULAR
                3 => Data.FontBitmaps.FONT_8_BOLD_data,        // FONT_8_BOLD
                10 => Data.FontBitmaps.FONT_12_REGULAR_FULL_data, // FONT_12_REGULAR_FULL
                11 => Data.FontBitmaps.FONT_12_BOLD_FULL_data,    // FONT_12_BOLD_FULL
                _ => Data.FontBitmaps.FONT_8_REGULAR_data
            };
        }

        private static byte[] GetFontWidths(byte fontType)
        {
            return fontType switch
            {
                0 => Data.FontBitmaps.FONT_16_REGULAR_width,
                1 => Data.FontBitmaps.FONT_16_BOLD_width,
                2 => Data.FontBitmaps.FONT_8_REGULAR_width,
                3 => Data.FontBitmaps.FONT_8_BOLD_width,
                10 => Data.FontBitmaps.FONT_12_REGULAR_FULL_width,
                11 => Data.FontBitmaps.FONT_12_BOLD_FULL_width,
                _ => Data.FontBitmaps.FONT_8_REGULAR_width
            };
        }

        private static ushort[] GetFontOffsets(byte fontType)
        {
            return fontType switch
            {
                0 => Data.FontBitmaps.FONT_16_REGULAR_offsets,
                1 => Data.FontBitmaps.FONT_16_BOLD_offsets,
                2 => Data.FontBitmaps.FONT_8_REGULAR_offsets,
                3 => Data.FontBitmaps.FONT_8_BOLD_offsets,
                10 => Data.FontBitmaps.FONT_12_REGULAR_FULL_offsets,
                11 => Data.FontBitmaps.FONT_12_BOLD_FULL_offsets,
                _ => Data.FontBitmaps.FONT_8_REGULAR_offsets
            };
        }

        /// <summary>
        /// RegLangFont struct (same as frmBusProject.cs line 521-540)
        /// </summary>
        public struct RegLangFont
        {
            public string full_bold_font;
            public string full_reg_font;
            public string half_bold_font;
            public string half_reg_font;
            public int full_bold_size;
            public int full_reg_size;
            public int half_bold_size;
            public int half_reg_size;
            public int full_bold_height;
            public int full_reg_height;
            public int half_bold_height;
            public int half_reg_height;
            public bool own_font;
        }

        private static readonly RegLangFont[] FontNames = new RegLangFont[20];

        /// <summary>
        /// Set font names for a language index. Populates FontNames[] with actual regional
        /// font names from the database. Called from PacketBuilder.SetRegionalFontsForExport.
        /// </summary>
        public static void SetFontNamesForLanguage(int languageNo, string fontName, int fontSize, int yPos)
        {
            if (languageNo < 0 || languageNo >= FontNames.Length) return;

            FontNames[languageNo].full_bold_font = fontName;
            FontNames[languageNo].full_bold_size = fontSize;
            FontNames[languageNo].full_bold_height = yPos;
            FontNames[languageNo].full_reg_font = fontName;
            FontNames[languageNo].full_reg_size = fontSize;
            FontNames[languageNo].full_reg_height = yPos;
            FontNames[languageNo].half_bold_font = fontName;
            FontNames[languageNo].half_bold_size = fontSize;
            FontNames[languageNo].half_bold_height = yPos;
            FontNames[languageNo].half_reg_font = fontName;
            FontNames[languageNo].half_reg_size = fontSize;
            FontNames[languageNo].half_reg_height = yPos;
            FontNames[languageNo].own_font = false;
        }

        static FontBitmapService()
        {
            // Initialize _fontNames (size 3) for BitmapGenerate method
            _fontNames[0].own_font = true;
            _fontNames[0].full_bold_font = "Microsoft Sans Serif";
            _fontNames[0].full_bold_size = 12;
            _fontNames[0].full_bold_height = 0;
            _fontNames[0].full_reg_font = "Microsoft Sans Serif";
            _fontNames[0].full_reg_size = 12;
            _fontNames[0].full_reg_height = 0;
            _fontNames[0].half_bold_font = "Microsoft Sans Serif";
            _fontNames[0].half_bold_size = 8;
            _fontNames[0].half_bold_height = 0;
            _fontNames[0].half_reg_font = "Microsoft Sans Serif";
            _fontNames[0].half_reg_size = 8;
            _fontNames[0].half_reg_height = 0;
            // Language 1 - Hindi (from tbl_languagedetails: lang1)
            // FullBold: ownfont,12,0  FullReg: Garamond,12,0
            // HalfBold: Garamond,8,0  HalfReg: Garamond,8,0
            _fontNames[1].own_font = false;
            _fontNames[1].full_bold_font = "ownfont";
            _fontNames[1].full_bold_size = 12;
            _fontNames[1].full_bold_height = 0;
            _fontNames[1].full_reg_font = "Garamond";
            _fontNames[1].full_reg_size = 12;
            _fontNames[1].full_reg_height = 0;
            _fontNames[1].half_bold_font = "Garamond";
            _fontNames[1].half_bold_size = 8;
            _fontNames[1].half_bold_height = 0;
            _fontNames[1].half_reg_font = "Garamond";
            _fontNames[1].half_reg_size = 8;
            _fontNames[1].half_reg_height = 0;

            // Language 2 - Telugu (from tbl_languagedetails: lang2)
            // FullBold: Mangal,10,-5  FullReg: Mangal,10,-5
            // HalfBold: Gautami,11,-7  HalfReg: Gautami,10,-5
            _fontNames[2].own_font = false;
            _fontNames[2].full_bold_font = "Mangal";
            _fontNames[2].full_bold_size = 10;
            _fontNames[2].full_bold_height = -5;
            _fontNames[2].full_reg_font = "Mangal";
            _fontNames[2].full_reg_size = 10;
            _fontNames[2].full_reg_height = -5;
            _fontNames[2].half_bold_font = "Gautami";
            _fontNames[2].half_bold_size = 11;
            _fontNames[2].half_bold_height = -7;
            _fontNames[2].half_reg_font = "Gautami";
            _fontNames[2].half_reg_size = 10;
            _fontNames[2].half_reg_height = -5;

            // font_names_init() - matches frmBusProject.cs:1471-1515
            // Language 0: own_font
            FontNames[0].own_font = true;
            FontNames[0].full_bold_font = "ownfont";
            FontNames[0].full_bold_size = 12;
            FontNames[0].full_bold_height = 0;
            FontNames[0].full_reg_font = "Microsoft Sans Serif";
            FontNames[0].full_reg_size = 12;
            FontNames[0].full_reg_height = 0;
            FontNames[0].half_bold_font = "Microsoft Sans Serif";
            FontNames[0].half_bold_size = 8;
            FontNames[0].half_bold_height = 0;
            FontNames[0].half_reg_font = "Microsoft Sans Serif";
            FontNames[0].half_reg_size = 8;
            FontNames[0].half_reg_height = 0;

            // Language 1 - Hindi (from tbl_languagedetails: lang1)
            // FullBold: ownfont,12,0  FullReg: Garamond,12,0
            // HalfBold: Garamond,8,0  HalfReg: Garamond,8,0
            FontNames[1].own_font = false;
            FontNames[1].full_bold_font = "ownfont";
            FontNames[1].full_bold_size = 12;
            FontNames[1].full_bold_height = 0;
            FontNames[1].full_reg_font = "Garamond";
            FontNames[1].full_reg_size = 12;
            FontNames[1].full_reg_height = 0;
            FontNames[1].half_bold_font = "Garamond";
            FontNames[1].half_bold_size = 8;
            FontNames[1].half_bold_height = 0;
            FontNames[1].half_reg_font = "Garamond";
            FontNames[1].half_reg_size = 8;
            FontNames[1].half_reg_height = 0;

            // Language 2 - Telugu (from tbl_languagedetails: lang2)
            // FullBold: Mangal,10,-5  FullReg: Mangal,10,-5
            // HalfBold: Gautami,11,-7  HalfReg: Gautami,10,-5
            FontNames[2].own_font = false;
            FontNames[2].full_bold_font = "Mangal";
            FontNames[2].full_bold_size = 10;
            FontNames[2].full_bold_height = -5;
            FontNames[2].full_reg_font = "Mangal";
            FontNames[2].full_reg_size = 10;
            FontNames[2].full_reg_height = -5;
            FontNames[2].half_bold_font = "Gautami";
            FontNames[2].half_bold_size = 11;
            FontNames[2].half_bold_height = -7;
            FontNames[2].half_reg_font = "Gautami";
            FontNames[2].half_reg_size = 10;
            FontNames[2].half_reg_height = -5;

            // Languages 3-19: fallback defaults (override at runtime if configured)
            for (int i = 3; i < 20; i++)
            {
                FontNames[i].full_bold_font = "Microsoft Sans Serif";
                FontNames[i].full_bold_size = 12;
                FontNames[i].full_bold_height = 0;
                FontNames[i].full_reg_font = "Microsoft Sans Serif";
                FontNames[i].full_reg_size = 12;
                FontNames[i].full_reg_height = 0;
                FontNames[i].half_bold_font = "Microsoft Sans Serif";
                FontNames[i].half_bold_size = 8;
                FontNames[i].half_bold_height = 0;
                FontNames[i].half_reg_font = "Microsoft Sans Serif";
                FontNames[i].half_reg_size = 8;
                FontNames[i].half_reg_height = 0;
            }
        }

        /// <summary>
        /// Ported from original frmBusProject.cs:bitmap_generate (lines 1209-1467).
        /// Exact port of: message + " ", no_columns = font_size * message.Length + 30,
        /// DrawString with Red brush, pixel scan (R==255), bit packing,
        /// trailing zero trim, even-length enforcement.
        /// screenPosition determines lines: 0(SCR_FULL), 3(FXD_FULL), 6(ALTER_FULL), 9(FLASH_FULL) → 16 lines; others → 8 lines.
        /// </summary>
        public static void BitmapGenerateOriginal(
            byte screenPosition,
            byte fontType,
            ref byte[] regBitMap,
            string message,
            string regFontName,
            ref int bitmapLength,
            byte languageNo)
        {
            if (string.IsNullOrEmpty(message))
            {
                regBitMap = new byte[0];
                bitmapLength = 0;
                return;
            }

            try
            {
                int lines;
                int noColumns;
                int font_size;
                int positionY;
                FontStyle fontStyle;
                string reg_font_name = regFontName;

                // Original: font lookup from font_names[language_no] with null-checks
                // languageNo 0-19 are valid; original uses font_names[languageNo] for ALL indices in range
                if (languageNo < 20)
                {
                    if (fontType == 1)
                    {
                        reg_font_name = FontNames[languageNo].full_bold_font ?? "Microsoft Sans Serif";
                    }
                    else if (fontType == 3)
                    {
                        reg_font_name = FontNames[languageNo].half_bold_font ?? "Microsoft Sans Serif";
                    }
                    else if (fontType == 0)
                    {
                        reg_font_name = FontNames[languageNo].full_reg_font ?? "Microsoft Sans Serif";
                    }
                    else if (fontType == 2)
                    {
                        reg_font_name = FontNames[languageNo].half_reg_font ?? "Microsoft Sans Serif";
                    }
                }

                // Handle "ownfont" - this is a special marker for embedded bitmaps, not a GDI+ font
                if (reg_font_name == "ownfont")
                    reg_font_name = "Mangal";

                // Validate font can render the text's script; substitute if needed
                // Fixes: Garamond configured for Devanagari text produces wrong bitmaps on .NET 8
                reg_font_name = ValidateFontForText(message, reg_font_name);

                // Original: line 1234 - message = message + " ";
                message = message + " ";

                // Original: lines 1248-1252 - lines determined by screen_position
                // SCR_FULL(0), FXD_FULL(3), ALTER_FULL(6), FLASH_FULL(9) → 16 lines
                // All other positions → 8 lines
                if (screenPosition == 0 || screenPosition == 3 || screenPosition == 6 || screenPosition == 9)
                    lines = 16;
                else
                    lines = 8;

                // Original: lines 1248-1250 - fontStyle determined by fontType
                if (fontType == 0 || fontType == 2)
                {
                    fontStyle = FontStyle.Regular;
                }
                else
                {
                    fontStyle = FontStyle.Bold;
                }

                // Original: lines 1277-1342 - get font_size from font_names[] struct
                if (languageNo < 20)
                {
                    if (fontType == 1) font_size = FontNames[languageNo].full_bold_size;
                    else if (fontType == 3) font_size = FontNames[languageNo].half_bold_size;
                    else if (fontType == 0) font_size = FontNames[languageNo].full_reg_size;
                    else font_size = FontNames[languageNo].half_reg_size;

                    // Fallback for zero sizes (original checks: if size == 0, use default)
                    if (font_size == 0)
                    {
                        if (fontType == 1 || fontType == 0) font_size = 12;
                        else font_size = 8;
                    }
                }
                else
                {
                    if (fontType == 1 || fontType == 0) font_size = 12;
                    else font_size = 8;
                }

                // Original: lines 1323-1341 - get Y position from font_names[] struct
                positionY = 0;
                if (languageNo < 20)
                {
                    if (fontType == 0)
                        positionY = FontNames[languageNo].full_reg_height;
                    else if (fontType == 2)
                        positionY = FontNames[languageNo].half_reg_height;
                    else if (fontType == 1)
                        positionY = FontNames[languageNo].full_bold_height;
                    else if (fontType == 3)
                        positionY = FontNames[languageNo].half_bold_height;
                }

                // Original: line 1342 - no_columns = font_size * message.Length;
                noColumns = font_size * message.Length;

                // Original: lines 1346-1349 - DisplayFont creation
                System.Drawing.Font DisplayFont;
                if (fontType == 0 || fontType == 2)
                    DisplayFont = new System.Drawing.Font(reg_font_name, font_size, FontStyle.Regular, GraphicsUnit.Point);
                else
                    DisplayFont = new System.Drawing.Font(reg_font_name, font_size, FontStyle.Bold, GraphicsUnit.Point);

                // Original: line 1353 - no_columns = no_columns + 30;
                noColumns = noColumns + 30;

                Console.WriteLine($"[BitmapGenerateOriginal] message_len={message.Length} font=\"{reg_font_name}\" font_size={font_size} style={(fontStyle == FontStyle.Bold ? "Bold" : "Regular")} lines={lines} noColumns={noColumns} positionY={positionY}");

                // === DIAGNOSTIC: Print font properties ===
                Console.WriteLine($"[BitmapGenerateOriginal] DisplayFont.Name={DisplayFont.Name} FontFamily.Name={DisplayFont.FontFamily.Name} Size={DisplayFont.Size} Style={DisplayFont.Style}");
                try
                {
                    var cellAscent = DisplayFont.FontFamily.GetCellAscent(0);
                    var internalLeading = DisplayFont.FontFamily.GetEmHeight(0);
                    Console.WriteLine($"[BitmapGenerateOriginal] FontEmHeight={internalLeading} CellAscent={cellAscent}");
                }
                catch { }

                // === FINAL VERIFICATION: Print complete font chain ===
                string langLabel = languageNo == 0 ? "English" : (languageNo == 1 ? "Reg1" : (languageNo == 2 ? "Reg2" : $"Lang{languageNo}"));
                string originalDbFont = regFontName;  // Original font from database before any changes
                string selectedFont = FontNames[languageNo].full_reg_font ?? "Microsoft Sans Serif";  // Font from FontNames[]
                if (fontType == 1) selectedFont = FontNames[languageNo].full_bold_font ?? "Microsoft Sans Serif";
                else if (fontType == 3) selectedFont = FontNames[languageNo].half_bold_font ?? "Microsoft Sans Serif";
                else if (fontType == 2) selectedFont = FontNames[languageNo].half_reg_font ?? "Microsoft Sans Serif";

                int positionX = 0;

                // Ensure diagnostic directory exists
                string diagDir = System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "debug_bitmaps");
                if (!System.IO.Directory.Exists(diagDir))
                    System.IO.Directory.CreateDirectory(diagDir);

                lock (_gdiLock)
                {
                    Bitmap BMP;
                    // Original: line 1355 - BMP = new Bitmap(no_columns, lines + 8);
                    BMP = new Bitmap(noColumns, lines + 8);

                    System.Drawing.Graphics BMP_Graphics = Graphics.FromImage(BMP);

                    BMP_Graphics.Clear(Color.Black);

                    // Original: lines 1364-1366
                    BMP_Graphics.CompositingQuality = System.Drawing.Drawing2D.CompositingQuality.HighQuality;
                    BMP_Graphics.TextRenderingHint = System.Drawing.Text.TextRenderingHint.SingleBitPerPixelGridFit;
                    BMP_Graphics.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.HighQuality;

                    int yPos = positionY;

                    // === FONT VERIFICATION (before DrawString) ===
                    Console.WriteLine($"========================================");
                    Console.WriteLine($"[FONT-VERIFY] Language : {langLabel}");
                    Console.WriteLine($"[FONT-VERIFY] Database Font : {originalDbFont}");
                    Console.WriteLine($"[FONT-VERIFY] Selected Font : {selectedFont}");
                    Console.WriteLine($"[FONT-VERIFY] Validated Font : {reg_font_name}");
                    Console.WriteLine($"[FONT-VERIFY] Font Size : {font_size}");
                    Console.WriteLine($"[FONT-VERIFY] Y Offset : {positionY}");
                    Console.WriteLine($"[FONT-VERIFY] Bitmap Width : {BMP.Width}");
                    Console.WriteLine($"[FONT-VERIFY] Bitmap Height : {BMP.Height}");
                    Console.WriteLine($"========================================");

                    try
                    {
                        // Original: line 1375 - DrawString with Red brush
                        BMP_Graphics.DrawString(message, DisplayFont, Brushes.Red, positionX, yPos);

                        // === POST-DrawString: Measure actual text size ===
                        SizeF textSize = BMP_Graphics.MeasureString(message, DisplayFont);
                        Console.WriteLine($"[FONT-VERIFY] TextRendered Width : {textSize.Width:F1}");
                        Console.WriteLine($"[FONT-VERIFY] TextRendered Height : {textSize.Height:F1}");
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"DrawString error: {ex.StackTrace}");
                    }

                    // === DIAGNOSTIC: Print bitmap and rendering details ===
                    SizeF textSize2 = BMP_Graphics.MeasureString(message, DisplayFont);
                    Console.WriteLine($"[BitmapGenerateOriginal] BMP.Width={BMP.Width} BMP.Height={BMP.Height}");
                    Console.WriteLine($"[BitmapGenerateOriginal] textSize.Width={textSize2.Width:F1} textSize.Height={textSize2.Height:F1}");
                    Console.WriteLine($"[BitmapGenerateOriginal] PixelOffsetMode={BMP_Graphics.PixelOffsetMode} InterpolationMode={BMP_Graphics.InterpolationMode}");

                    // === DIAGNOSTIC: Save intermediate bitmap for visual comparison ===
                    try
                    {
                        string safeMsg = System.Text.RegularExpressions.Regex.Replace(message, @"[^\w\-\s]", "_").Trim();
                        string diagFile = System.IO.Path.Combine(diagDir,
                            $"bitmap_original_lang{languageNo}_ft{fontType}_{safeMsg.Substring(0, Math.Min(30, safeMsg.Length))}.png");
                        BMP.Save(diagFile, ImageFormat.Png);
                        Console.WriteLine($"[BitmapGenerateOriginal] DIAG bitmap saved: {diagFile}");
                    }
                    catch (Exception diagEx)
                    {
                        Console.WriteLine($"[BitmapGenerateOriginal] DIAG save failed: {diagEx.Message}");
                    }

                    DisplayFont.Dispose();

                    // Original: line 1412 - reg_bit_map = new byte[no_columns * 2 + 30];
                    regBitMap = new byte[noColumns * 2 + 30];

                    int i = 0;
                    int j = 0;
                    int byteindex = 0;
                    byte bitindex = 0;
                    byte temp;

            // Original: lines 1414-1436 - pixel scan + bit packing
            for (i = 0; i < noColumns; i++)
            {
                for (j = 0; j < lines; j++)
                {
                    temp = 0;
                    if (BMP.GetPixel(i, j).R == 255)
                    {
                        temp = Convert.ToByte(1 << bitindex);
                    }
                    regBitMap[byteindex] |= temp;
                    bitindex++;
                    if (bitindex > 7)
                    {
                        bitindex = 0;
                        byteindex++;
                    }
                }
            }

            // === DIAGNOSTIC: Log bitmap generation details ===
            int rawBitmapLength = byteindex;
            Console.WriteLine($"[BitmapGenerate] message=\"{message}\" (length={message.Length})");
            Console.WriteLine($"[BitmapGenerate] font=\"{reg_font_name}\" font_size={font_size} positionY={positionY}");
            Console.WriteLine($"[BitmapGenerate] noColumns={noColumns} lines={lines} BMP size={BMP.Width}x{BMP.Height}");
            Console.WriteLine($"[BitmapGenerate] regBitMap.Length={regBitMap.Length} raw byteindex={rawBitmapLength}");

                    // Original: lines 1437-1445 - trailing zero trim
                    i = regBitMap.Length;
                    while (i > 0)
                    {
                        if (regBitMap[i - 1] != 0)
                            break;
                        i = i - 1;
                    }

                    // Original: lines 1446-1456 - even-length enforcement
                    i = i + 1;
                    regBitMap[i] = 0;
                    if (i % 2 == 0)
                    {
                        bitmapLength = i;
                    }
                    else
                    {
                        regBitMap[i] = 0;
                        bitmapLength = i + 1;
                    }

                    // === DIAGNOSTIC: Log final bitmap dimensions ===
                    Console.WriteLine($"[BitmapGenerate] FINAL bitmapLength={bitmapLength} (0x{bitmapLength:X4})");
                    if (bitmapLength > 0)
                    {
                        int hexLen = Math.Min(bitmapLength, 48);
                        Console.WriteLine($"[BitmapGenerate] FIRST {hexLen} bytes HEX: {BitConverter.ToString(regBitMap, 0, hexLen).Replace("-", " ").ToLower()}");
                    }

                    BMP_Graphics.Dispose();
                    BMP.Dispose();
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"BitmapGenerateOriginal error: {ex.StackTrace}");
                regBitMap = new byte[0];
                bitmapLength = 0;
            }
        }

        /// <summary>
        /// Return the font name from FontNames[languageNo] for the given fontType.
        /// Falls back to "Microsoft Sans Serif" if not configured.
        /// </summary>
        private static string GetRegionalFontNameByChar(string text, byte fontType = 0, byte languageNo = 1)
        {
            if (languageNo < 20)
            {
                string font = fontType switch
                {
                    1 => FontNames[languageNo].full_bold_font,
                    3 => FontNames[languageNo].half_bold_font,
                    2 => FontNames[languageNo].half_reg_font,
                    _ => FontNames[languageNo].full_reg_font
                };
                if (!string.IsNullOrEmpty(font)) return font;
            }
            return "Microsoft Sans Serif";
        }

        /// <summary>
        /// Encode text to bitmap. ASCII uses embedded font bitmaps,
        /// non-ASCII uses original bitmap_generate logic (ported from frmBusProject.cs).
        /// </summary>
        public static byte[] EncodeTextToBitmap(string text, byte fontType, byte languageNo, byte screenPosition = 0)
        {
            if (string.IsNullOrEmpty(text)) return new byte[0];

            // Check if text is ASCII only
            bool isAscii = true;
            foreach (char c in text)
            {
                if (c > 127) { isAscii = false; break; }
            }

            if (isAscii)
            {
                // ASCII: use embedded font bitmaps
                var result = new List<byte>();
                bool hasContent = false;
                for (int idx = 0; idx < text.Length; idx++)
                {
                    var charBitmap = GetCharBitmap(text[idx], fontType);
                    if (charBitmap != null && charBitmap.Length > 0)
                    {
                        result.AddRange(charBitmap);
                        hasContent = true;
                    }
                }
                if (hasContent)
                {
                    Console.WriteLine($"[FontBitmap] ASCII text \"{text}\" -> fontType={fontType}, result={result.Count} bytes (embedded font bitmap)");
                    return result.ToArray();
                }
            }

            // Non-ASCII: use original bitmap_generate logic
            string fontName = GetRegionalFontNameByChar(text, fontType, languageNo);
            // Validate font can render the text's script; substitute if needed
            fontName = ValidateFontForText(text, fontName);
            byte[] regBitMap = new byte[0];
            int bitmapLength = 0;
            int lines = (screenPosition == 0 || screenPosition == 3 || screenPosition == 6 || screenPosition == 9) ? 16 : 8;
            int noColumns = text.Length * 12 + 30; // estimated: font_size * text.Length + 30
            Console.WriteLine($"[FontBitmap] Non-ASCII text \"{text}\" -> fontType={fontType}, langNo={languageNo}, screenPos={screenPosition}, font=\"{fontName}\", lines={lines}, estNoColumns={noColumns}");

            BitmapGenerateOriginal(screenPosition, fontType, ref regBitMap, text, fontName, ref bitmapLength, languageNo);

            // Extract the trimmed bitmap
            if (bitmapLength > 0 && bitmapLength <= regBitMap.Length)
            {
                var trimmed = new byte[bitmapLength];
                Array.Copy(regBitMap, trimmed, bitmapLength);
                Console.WriteLine($"[FontBitmap] Non-ASCII bitmapLength={bitmapLength}, regBitMap.Length={regBitMap.Length}, HEX={BitConverter.ToString(trimmed, 0, Math.Min(trimmed.Length, 32)).Replace("-", " ").ToLower()}");
                return trimmed;
            }
            Console.WriteLine($"[FontBitmap] Non-ASCII bitmapLength={bitmapLength}, returning regBitMap.Length={regBitMap.Length}");
            return regBitMap;
        }

        /// <summary>
        /// Encode text to ASCII bytes (extracts low byte from UTF-16LE)
        /// </summary>
        public static byte[] EncodeTextToAscii(string text)
        {
            var bytes = new byte[text.Length];
            for (int i = 0; i < text.Length; i++)
            {
                bytes[i] = (byte)(text[i] & 0xFF);
            }
            return bytes;
        }

        /// <summary>
        /// Encode text to bitmap data.
        /// - Pure ASCII text: uses embedded font bitmaps (per-character, works correctly for fixed-width fonts)
        /// - Non-ASCII text: uses original bitmap_generate logic (ported from frmBusProject.cs)
        /// </summary>
        public static byte[] EncodeTextToBitmap(string text, byte fontType)
        {
            return EncodeTextToBitmap(text, fontType, 1, 0); // languageNo=1, screenPosition=0 (SCR_FULL)
        }
    }
}