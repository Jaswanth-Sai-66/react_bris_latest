using System.Linq;
using BrisPacketEngine.Data;
using BrisPacketEngine.Models;

namespace BrisPacketEngine.Services
{
    public static class PacketBuilder
    {
        /// <summary>
        /// Writes a data block in exact .NET format: [length_high][length_low][font][pos][speed][data...]
        /// Matches frmRouteConfig.cs:360-387 (route no), 397-433 (source), 441-478 (dest), 490-531 (via).
        /// For empty blocks, writes [0x00][0x00] (no metadata).
        /// </summary>
        private static void WriteDataBlock(byte[] buffer, ref int byteInc, byte[] data, byte fontType, byte position, byte scrollSpeed)
        {
            if (data == null || data.Length == 0)
            {
                buffer[byteInc++] = 0;
                buffer[byteInc++] = 0;
                return;
            }

            UInt16 length = (UInt16)data.Length;
            byte[] lenBytes = BitConverter.GetBytes(length);
            // Write big-endian (matches .NET: RouteNoLength[1]=high, RouteNoLength[0]=low)
            buffer[byteInc++] = lenBytes[1]; // high byte
            buffer[byteInc++] = lenBytes[0]; // low byte

            // Write metadata (matches .NET: font, pos, speed)
            buffer[byteInc++] = fontType;
            buffer[byteInc++] = position;
            buffer[byteInc++] = scrollSpeed;

            // Write data
            Array.Copy(data, 0, buffer, byteInc, data.Length);
            byteInc += data.Length;
        }

        public static byte[] GenerateRoutePacket(RoutePacketRequest req)
        {
            int destAddr = GetDestAddress(req.BoardType);
            var buffer = new byte[PacketConstants.MAX_PKT_BUFFER_SIZE];
            int byteInc = PacketConstants.DATA_BYTE;
            WritePacketHeader(buffer, (byte)destAddr);
            buffer[byteInc++] = req.DataSave ? (byte)1 : (byte)0;
            // data_bitmap: matches original .NET frmRouteConfig.cs:327 (objDisStruct[0].data_bitmap)
            // 0 = text/unicode format (route packets), 2 = bitmap format (slogan packets)
            buffer[byteInc++] = req.DataBitmap ? (byte)1 : (byte)0;
            var langList = req.Languages ?? new[] { new LanguageData { Code = "en", RouteNo = req.RouteNo, SourceStn = req.SourceStn, DestStn = req.DestStn, ViaStn = req.ViaStn } };
            buffer[byteInc++] = (byte)langList.Length;

            // Validate and clamp font/pos/speed values to match .NET ranges
            // Font: 0-3 (FONT_16_BOLD=0, FONT_16_REG=1, FONT_8_BOLD=2, FONT_8_REG=3)
            // Pos: 0-15 (scroll/fixed positions)
            // Speed: 0-8 (scroll speeds, 8 = DEFAULT_SCR_SPEED_FD_SD_RD)
            byte routeFont = ClampFont(req.RouteFont);
            byte routePos = ClampPos(req.RoutePos);
            byte routeSpeed = ClampSpeed(req.RouteSpeed);
            byte srcFont = ClampFont(req.SrcFont);
            byte srcPos = ClampPos(req.SrcPos);
            byte srcSpeed = ClampSpeed(req.SrcSpeed);
            byte desFont = ClampFont(req.DesFont);
            byte desPos = ClampPos(req.DesPos);
            byte desSpeed = ClampSpeed(req.DesSpeed);
            byte viaFont = ClampFont(req.ViaFont);
            byte viaPos = ClampPos(req.ViaPos);
            byte viaSpeed = ClampSpeed(req.ViaSpeed);

            int langIndex = 0;
            foreach (var lang in langList)
            {
                bool isEnglish = (langIndex == 0);
                bool isRegionalLang = !isEnglish;
                
                // RouteNo: Regional languages inherit the route number from the main route.
                // Original .NET writes the route number in ALL language blocks when
                // chk_reg_language_name is enabled. The route number is the same across
                // English, Reg1, and Reg2 blocks.
                string lRouteNo = lang.RouteNo ?? req.RouteNo ?? "";
                
                // Station names: NO fallback to English for regional languages.
                // Original .NET frmRouteConfig.cs writes empty blocks for missing regional names.
                string lSourceStn = lang.SourceStn ?? "";
                string lDestStn = lang.DestStn ?? "";
                string lViaStn = lang.ViaStn ?? "";

                // Type byte: matches .NET frmRouteConfig.cs
                // English (lang_cnt=0): type = 0x00 (all ASCII)
                // Reg1/Reg2 (lang_cnt>=1): type = 0x0E (route unicode + src/des/via bitmap)
                //   bit 0 = 0 (route as unicode text, not bitmap)
                //   bit 1 = 1 (source as bitmap)
                //   bit 2 = 1 (destination as bitmap)
                //   bit 3 = 1 (via as bitmap)
                byte typeByte = isRegionalLang ? (byte)0x0E : (byte)0x00;
                buffer[byteInc++] = typeByte;

                // === ROUTE NUMBER BLOCK ===
                // .NET format: [length_high][length_low][font][pos][speed][data...]
                // For English: ASCII encoded (low bytes from UTF-16, like .NET stepping i+=2)
                // For Reg1/Reg2: Also ASCII for route number (same route number, not bitmap)
                //   The original .NET writes route number for ALL languages (lines 360-395, 568-622)
                var routeData = EncodeTextToAsciiLowBytes(lRouteNo);
                WriteDataBlock(buffer, ref byteInc, routeData, routeFont, routePos, routeSpeed);

                // === SOURCE STATION BLOCK ===
                // For English: ASCII encoded
                // For Reg1/Reg2: Bitmap encoded (rendered with GDI+)
                var srcData = isRegionalLang
                    ? FontBitmapService.EncodeTextToBitmap(lSourceStn, srcFont, (byte)langIndex, srcPos)
                    : EncodeTextToAsciiLowBytes(lSourceStn);
                if (isRegionalLang)
                {
                    var hex = srcData.Length > 0 ? BitConverter.ToString(srcData, 0, Math.Min(srcData.Length, 20)).Replace("-", " ").ToLower() : "(empty)";
                    Console.WriteLine($"[PacketBuilder] Reg{langIndex} Source bitmap length = {srcData.Length} (text=\"{lSourceStn}\", len=\"{lSourceStn?.Length}\") hex_start={hex}...");
                }
                WriteDataBlock(buffer, ref byteInc, srcData, srcFont, srcPos, srcSpeed);

                // === DESTINATION STATION BLOCK ===
                // For English: ASCII encoded
                // For Reg1/Reg2: Bitmap encoded
                var desData = isRegionalLang
                    ? FontBitmapService.EncodeTextToBitmap(lDestStn, desFont, (byte)langIndex, desPos)
                    : EncodeTextToAsciiLowBytes(lDestStn);
                if (isRegionalLang)
                {
                    var hex = desData.Length > 0 ? BitConverter.ToString(desData, 0, Math.Min(desData.Length, 20)).Replace("-", " ").ToLower() : "(empty)";
                    Console.WriteLine($"[PacketBuilder] Reg{langIndex} Dest bitmap length = {desData.Length} (text=\"{lDestStn}\", len=\"{lDestStn?.Length}\") hex_start={hex}...");
                }
                WriteDataBlock(buffer, ref byteInc, desData, desFont, desPos, desSpeed);

                // === VIA STATION BLOCK ===
                // For English: ASCII encoded
                // For Reg1/Reg2: Bitmap encoded
                var viaData = isRegionalLang
                    ? FontBitmapService.EncodeTextToBitmap(lViaStn, viaFont, (byte)langIndex, viaPos)
                    : EncodeTextToAsciiLowBytes(lViaStn);
                if (isRegionalLang)
                {
                    var hex = viaData.Length > 0 ? BitConverter.ToString(viaData, 0, Math.Min(viaData.Length, 20)).Replace("-", " ").ToLower() : "(empty)";
                    Console.WriteLine($"[PacketBuilder] Reg{langIndex} Via bitmap length = {viaData.Length} (text=\"{lViaStn}\", len=\"{lViaStn?.Length}\") hex_start={hex}...");
                }
                WriteDataBlock(buffer, ref byteInc, viaData, viaFont, viaPos, viaSpeed);

                langIndex++;
            }

            // .NET padding: 10 zero-pairs after all language blocks
            // (matches frmRouteConfig.cs padding before checksum)
            for (int i = 0; i < 10; i++) {
                buffer[byteInc++] = 0;
                buffer[byteInc++] = 0;
            }

            int pktLength = byteInc;
            buffer[PacketConstants.PKT_LEN_LSB_BYTE] = (byte)(pktLength & 0xFF);
            buffer[PacketConstants.PKT_LEN_MSB_BYTE] = (byte)((pktLength >> 8) & 0xFF);
            pktLength += 2;
            ComputeChecksum(buffer, pktLength);
            return buffer[..pktLength];
        }

        /// <summary>
        /// Clamp font type to valid range (0-15).
        /// Font types 0-3 are the standard display board fonts.
        /// </summary>
        private static byte ClampFont(byte font)
        {
            if (font > 15) return 1; // Default to FONT_16_REG if out of range
            return font;
        }

        /// <summary>
        /// Clamp position to valid range (0-15).
        /// </summary>
        private static byte ClampPos(byte pos)
        {
            if (pos > 15) return 8; // Default to ROUTE_LFT_FULL if out of range
            return pos;
        }

        /// <summary>
        /// Clamp scroll speed to valid range (0-8).
        /// 0 = fixed, 1-8 = scroll speeds (8 = DEFAULT_SCR_SPEED_FD_SD_RD)
        /// </summary>
        private static byte ClampSpeed(byte speed)
        {
            if (speed > 8) return 8; // Default to DEFAULT_SCR_SPEED if out of range
            return speed;
        }

        /// <summary>
        /// Encode text to ASCII bytes by extracting low byte from each UTF-16 character.
        /// This exactly matches the .NET behavior: for (i = 0; i < array.Length; i += 2) write array[i].
        /// The length written is the string's character count (not byte count).
        /// No null terminator is added.
        /// </summary>
        private static byte[] EncodeTextToAsciiLowBytes(string text)
        {
            if (string.IsNullOrEmpty(text)) return Array.Empty<byte>();
            var bytes = new byte[text.Length];
            for (int i = 0; i < text.Length; i++)
            {
                bytes[i] = (byte)(text[i] & 0xFF);
            }
            return bytes;
        }
        public static byte[] GenerateSloganPacket(SloganPacketRequest req)
        {
            int destAddr = GetDestAddressForSlogan(req.BoardType);
            var buffer = new byte[PacketConstants.MAX_PKT_BUFFER_SIZE];
            int byteInc = 10;
            buffer[PacketConstants.HEADER_BYTE1] = PacketConstants.HEADER1;
            buffer[PacketConstants.HEADER_BYTE2] = PacketConstants.HEADER2;
            buffer[PacketConstants.SRC_ADDR_BYTE] = PacketConstants.VMU_ADDR;
            buffer[PacketConstants.DES_ADDR_BYTE] = (byte)destAddr;
            buffer[PacketConstants.FC_BYTE] = PacketConstants.DATA_PKT;
            buffer[PacketConstants.DATA_BYTE] = req.DataSave ? (byte)1 : (byte)0;
            buffer[byteInc++] = req.DataBitmap ? (byte)1 : (byte)0;
            buffer[byteInc++] = 1;
            buffer[byteInc++] = req.DataBitmap ? (byte)1 : (byte)0;
            var sloganData = req.DataBitmap ? FontBitmapService.EncodeTextToBitmap(req.SloganText, req.FontType, 0, req.Position) : FontBitmapService.EncodeTextToAscii(req.SloganText);
            WriteUInt16BigEndian(buffer, byteInc, sloganData.Length);
            byteInc += 2;
            if (sloganData.Length > 0)
            {
                buffer[byteInc++] = req.FontType;
                buffer[byteInc++] = req.Position;
                buffer[byteInc++] = req.ScrollSpeed;
                Array.Copy(sloganData, 0, buffer, byteInc, sloganData.Length);
                byteInc += sloganData.Length;
            }
            int pktLength = byteInc + 2;
            buffer[PacketConstants.PKT_LEN_LSB_BYTE] = (byte)(pktLength & 0xFF);
            buffer[PacketConstants.PKT_LEN_MSB_BYTE] = (byte)((pktLength >> 8) & 0xFF);
            ComputeChecksum(buffer, pktLength);
            return buffer[..pktLength];
        }
        public static byte[] GenerateCurPacket(CurPacketRequest req)
        {
            var buffer = new byte[PacketConstants.MAX_PKT_BUFFER_SIZE];
            buffer[PacketConstants.HEADER_BYTE1] = PacketConstants.HEADER1;
            buffer[PacketConstants.HEADER_BYTE2] = PacketConstants.HEADER2;
            buffer[PacketConstants.SRC_ADDR_BYTE] = PacketConstants.VMU_ADDR;
            buffer[PacketConstants.DES_ADDR_BYTE] = PacketConstants.ID_ADDR;
            buffer[PacketConstants.FC_BYTE] = PacketConstants.DATA_PKT;
            int byteInc = PacketConstants.DATA_BYTE;
            buffer[byteInc++] = 0;  // data_save = 0
            buffer[byteInc++] = 1;  // message_type = 1
            buffer[byteInc++] = 0;  // message_no = 0
            buffer[byteInc++] = 0;  // no_times_scroll (0 = continuous, matches .NET default)

            // Build language bitmask (matches .NET frmStationNames.cs:4312-4327)
            // 0x01 = English, 0x02 = Reg1, 0x04 = Reg2
            byte langBitmask = 0;
            byte langCount = 0;
            if (req.EngEnabled) { langBitmask |= 0x01; langCount++; }
            if (req.Reg1Enabled) { langBitmask |= 0x02; langCount++; }
            if (req.Reg2Enabled) { langBitmask |= 0x04; langCount++; }
            if (langCount == 0) { langBitmask = 0x01; langCount = 1; } // default to English
            buffer[byteInc++] = langBitmask;

            // Write English line(s) if enabled
            if (req.EngEnabled)
            {
                var line1Data = FontBitmapService.EncodeTextToAscii(req.StopName);
                if (line1Data.Length > 0)
                {
                    WriteUInt16BigEndian(buffer, byteInc, line1Data.Length);
                    byteInc += 2;
                    buffer[byteInc++] = 0;       // type = 0 (English)
                    buffer[byteInc++] = req.FontType;
                    buffer[byteInc++] = req.Position;
                    buffer[byteInc++] = req.ScrollSpeed;
                    Array.Copy(line1Data, 0, buffer, byteInc, line1Data.Length);
                    byteInc += line1Data.Length;
                }
                else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }

                // Next stop line 2 (English)
                var line2Data = FontBitmapService.EncodeTextToAscii(req.NextStopName);
                if (line2Data.Length > 0)
                {
                    WriteUInt16BigEndian(buffer, byteInc, line2Data.Length);
                    byteInc += 2;
                    buffer[byteInc++] = 0;       // type = 0 (English)
                    buffer[byteInc++] = req.FontType;
                    buffer[byteInc++] = req.Position;
                    buffer[byteInc++] = req.ScrollSpeed;
                    Array.Copy(line2Data, 0, buffer, byteInc, line2Data.Length);
                    byteInc += line2Data.Length;
                }
                else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }
            }
            else
            {
                // Empty English lines
                buffer[byteInc++] = 0; buffer[byteInc++] = 0;
                buffer[byteInc++] = 0; buffer[byteInc++] = 0;
            }

            // Write Reg1 line(s) if enabled (matches .NET type=0x01 bitmap encoding)
            if (req.Reg1Enabled && !string.IsNullOrEmpty(req.Reg1StopName))
            {
                var reg1Data = FontBitmapService.EncodeTextToBitmap(req.Reg1StopName, req.Reg1FontType.GetValueOrDefault(req.FontType), 1, req.Reg1Position.GetValueOrDefault(req.Position));
                if (reg1Data.Length > 0)
                {
                    WriteUInt16BigEndian(buffer, byteInc, reg1Data.Length);
                    byteInc += 2;
                    buffer[byteInc++] = 0x01;    // type = 0x01 (Reg1 bitmap)
                    buffer[byteInc++] = req.Reg1FontType.GetValueOrDefault(req.FontType);
                    buffer[byteInc++] = req.Reg1Position.GetValueOrDefault(req.Position);
                    buffer[byteInc++] = req.Reg1ScrollSpeed.GetValueOrDefault(req.ScrollSpeed);
                    Array.Copy(reg1Data, 0, buffer, byteInc, reg1Data.Length);
                    byteInc += reg1Data.Length;
                }
                else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }

                // Reg1 next stop line 2
                if (!string.IsNullOrEmpty(req.Reg1StopName) && req.Reg1StopName != req.StopName)
                {
                    var reg1Line2Data = FontBitmapService.EncodeTextToBitmap(req.Reg1StopName, req.Reg1FontType.GetValueOrDefault(req.FontType), 1, req.Reg1Position.GetValueOrDefault(req.Position));
                    if (reg1Line2Data.Length > 0)
                    {
                        WriteUInt16BigEndian(buffer, byteInc, reg1Line2Data.Length);
                        byteInc += 2;
                        buffer[byteInc++] = 0x01;
                        buffer[byteInc++] = req.Reg1FontType.GetValueOrDefault(req.FontType);
                        buffer[byteInc++] = req.Reg1Position.GetValueOrDefault(req.Position);
                        buffer[byteInc++] = req.Reg1ScrollSpeed.GetValueOrDefault(req.ScrollSpeed);
                        Array.Copy(reg1Line2Data, 0, buffer, byteInc, reg1Line2Data.Length);
                        byteInc += reg1Line2Data.Length;
                    }
                    else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }
                }
                else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }
            }
            else if (req.Reg1Enabled)
            {
                // Reg1 enabled but no data
                buffer[byteInc++] = 0; buffer[byteInc++] = 0;
                buffer[byteInc++] = 0; buffer[byteInc++] = 0;
            }

            // Write Reg2 line(s) if enabled (matches .NET type=0x02 bitmap encoding)
            if (req.Reg2Enabled && !string.IsNullOrEmpty(req.Reg2StopName))
            {
                var reg2Data = FontBitmapService.EncodeTextToBitmap(req.Reg2StopName, req.Reg2FontType.GetValueOrDefault(req.FontType), 2, req.Reg2Position.GetValueOrDefault(req.Position));
                if (reg2Data.Length > 0)
                {
                    WriteUInt16BigEndian(buffer, byteInc, reg2Data.Length);
                    byteInc += 2;
                    buffer[byteInc++] = 0x02;    // type = 0x02 (Reg2 bitmap)
                    buffer[byteInc++] = req.Reg2FontType.GetValueOrDefault(req.FontType);
                    buffer[byteInc++] = req.Reg2Position.GetValueOrDefault(req.Position);
                    buffer[byteInc++] = req.Reg2ScrollSpeed.GetValueOrDefault(req.ScrollSpeed);
                    Array.Copy(reg2Data, 0, buffer, byteInc, reg2Data.Length);
                    byteInc += reg2Data.Length;
                }
                else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }

                // Reg2 next stop line 2
                if (!string.IsNullOrEmpty(req.Reg2StopName) && req.Reg2StopName != req.StopName)
                {
                    var reg2Line2Data = FontBitmapService.EncodeTextToBitmap(req.Reg2StopName, req.Reg2FontType.GetValueOrDefault(req.FontType), 2, req.Reg2Position.GetValueOrDefault(req.Position));
                    if (reg2Line2Data.Length > 0)
                    {
                        WriteUInt16BigEndian(buffer, byteInc, reg2Line2Data.Length);
                        byteInc += 2;
                        buffer[byteInc++] = 0x02;
                        buffer[byteInc++] = req.Reg2FontType.GetValueOrDefault(req.FontType);
                        buffer[byteInc++] = req.Reg2Position.GetValueOrDefault(req.Position);
                        buffer[byteInc++] = req.Reg2ScrollSpeed.GetValueOrDefault(req.ScrollSpeed);
                        Array.Copy(reg2Line2Data, 0, buffer, byteInc, reg2Line2Data.Length);
                        byteInc += reg2Line2Data.Length;
                    }
                    else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }
                }
                else { buffer[byteInc++] = 0; buffer[byteInc++] = 0; }
            }
            else if (req.Reg2Enabled)
            {
                // Reg2 enabled but no data
                buffer[byteInc++] = 0; buffer[byteInc++] = 0;
                buffer[byteInc++] = 0; buffer[byteInc++] = 0;
            }

            int pktLength = byteInc;
            buffer[PacketConstants.PKT_LEN_LSB_BYTE] = (byte)(pktLength & 0xFF);
            buffer[PacketConstants.PKT_LEN_MSB_BYTE] = (byte)((pktLength >> 8) & 0xFF);
            pktLength += 2;
            ComputeChecksum(buffer, pktLength);
            return buffer[..pktLength];
        }
        public static BulkExportResponse GenerateBulkExport(BulkExportRequest req)
        {
            var response = new BulkExportResponse();
            var files = response.Files;

            int frontDisplayCount = 0;
            int sideDisplayCount = 0;
            int rearDisplayCount = 0;
            int stopDisplayCount = 0;
            int sloganDisplayCount = 0;

            // Generate route packets (FDB, SDB, RDB) for each route
            // CRITICAL FIX: Build languages separately for each board type.
            // Node.js buildRouteLanguageArray() uses different board settings per board type.
            // Previously, a single language list (built from Front settings) was shared across
            // all three displays, causing mismatched language blocks when Side/Rear had
            // different ChkReg1/ChkReg2 settings.
            foreach (var route in req.Routes)
            {
                // Build languages for Front board
                var frontLangs = BuildLanguagesForExport(route, req.BoardSettings?.Front);
                Console.WriteLine($"[.NET PacketEngine] Route \"{route.RouteName}\" Front: {frontLangs.Count} language block(s)");

                // Build languages for Side board
                var sideLangs = BuildLanguagesForExport(route, req.BoardSettings?.Side);
                Console.WriteLine($"[.NET PacketEngine] Route \"{route.RouteName}\" Side: {sideLangs.Count} language block(s)");

                // Build languages for Rear board
                var rearLangs = BuildLanguagesForExport(route, req.BoardSettings?.Rear);
                Console.WriteLine($"[.NET PacketEngine] Route \"{route.RouteName}\" Rear: {rearLangs.Count} language block(s)");

                // FDB (Front Display)
                var fdb = GenerateRoutePacketFromExport(route, PacketConstants.FRONT_DB, req.BoardSettings?.Front, frontLangs);
                files.Add(new ExportFile { Name = $"route/{route.RouteName}.fdb", Base64Data = Convert.ToBase64String(fdb) });
                Console.WriteLine($"[.NET PacketEngine] Writing Front Display: route/{route.RouteName}.fdb ({fdb.Length} bytes)");
                frontDisplayCount++;

                // SDB (Side Display)
                var sdb = GenerateRoutePacketFromExport(route, PacketConstants.SIDE_DB, req.BoardSettings?.Side, sideLangs);
                files.Add(new ExportFile { Name = $"route/{route.RouteName}.sdb", Base64Data = Convert.ToBase64String(sdb) });
                Console.WriteLine($"[.NET PacketEngine] Writing Side Display: route/{route.RouteName}.sdb ({sdb.Length} bytes)");
                sideDisplayCount++;

                // RDB (Rear Display)
                var rdb = GenerateRoutePacketFromExport(route, PacketConstants.REAR_DB, req.BoardSettings?.Rear, rearLangs);
                files.Add(new ExportFile { Name = $"route/{route.RouteName}.rdb", Base64Data = Convert.ToBase64String(rdb) });
                Console.WriteLine($"[.NET PacketEngine] Writing Rear Display: route/{route.RouteName}.rdb ({rdb.Length} bytes)");
                rearDisplayCount++;
            }

            Console.WriteLine($"[.NET PacketEngine] Writing Front Display: {frontDisplayCount} records");
            Console.WriteLine($"[.NET PacketEngine] Writing Side Display: {sideDisplayCount} records");
            Console.WriteLine($"[.NET PacketEngine] Writing Rear Display: {rearDisplayCount} records");

            // Generate stop packets (CUR, NXT, ARR) for each stop
            var internalSettings = req.BoardSettings?.Internal;
            var internalFont = internalSettings?.Line1Font ?? 2;
            var internalPos = internalSettings?.Line1Pos ?? 0;
            var internalSpeed = internalSettings?.Line1Speed ?? 8;
            var reg1Enabled = internalSettings?.ChkLang2 == true;
            var reg2Enabled = internalSettings?.ChkLang3 == true;
            var reg1Font = internalSettings?.Reg1Font ?? internalFont;
            var reg1Pos = internalSettings?.Reg1Pos ?? internalPos;
            var reg1Speed = internalSettings?.Reg1Speed ?? internalSpeed;
            var reg2Font = internalSettings?.Reg2Font ?? internalFont;
            var reg2Pos = internalSettings?.Reg2Pos ?? internalPos;
            var reg2Speed = internalSettings?.Reg2Speed ?? internalSpeed;

            foreach (var stop in req.Stops)
            {
                var fileName = stop.FileName;
                var folder = $"stopname/{fileName}";

                // CUR (Current stop)
                var cur = GenerateCurPacketForExport(stop.StopName, "", stop.Reg1StopName, stop.Reg2StopName,
                    internalFont, internalPos, internalSpeed, reg1Enabled, reg2Enabled,
                    reg1Font, reg1Pos, reg1Speed, reg2Font, reg2Pos, reg2Speed);
                files.Add(new ExportFile { Name = $"{folder}/{fileName}.cur", Base64Data = Convert.ToBase64String(cur) });
                Console.WriteLine($"[.NET PacketEngine] Writing Stop Display (CUR): {folder}/{fileName}.cur ({cur.Length} bytes)");
                stopDisplayCount++;

                // NXT (Next stop)
                var nxt = GenerateCurPacketForExport(stop.StopName, "", stop.Reg1StopName, stop.Reg2StopName,
                    internalFont, internalPos, internalSpeed, reg1Enabled, reg2Enabled,
                    reg1Font, reg1Pos, reg1Speed, reg2Font, reg2Pos, reg2Speed);
                files.Add(new ExportFile { Name = $"{folder}/{fileName}.nxt", Base64Data = Convert.ToBase64String(nxt) });
                Console.WriteLine($"[.NET PacketEngine] Writing Stop Display (NXT): {folder}/{fileName}.nxt ({nxt.Length} bytes)");
                stopDisplayCount++;

                // ARR (Arrival stop)
                var arr = GenerateCurPacketForExport("Arriving Stop Is " + stop.StopName, "", stop.Reg1StopName, stop.Reg2StopName,
                    internalFont, internalPos, internalSpeed, reg1Enabled, reg2Enabled,
                    reg1Font, reg1Pos, reg1Speed, reg2Font, reg2Pos, reg2Speed);
                files.Add(new ExportFile { Name = $"{folder}/{fileName}.arr", Base64Data = Convert.ToBase64String(arr) });
                Console.WriteLine($"[.NET PacketEngine] Writing Stop Display (ARR): {folder}/{fileName}.arr ({arr.Length} bytes)");
                stopDisplayCount++;
            }

            Console.WriteLine($"[.NET PacketEngine] Writing Stop Display: {stopDisplayCount} records (CUR/NXT/ARR)");

            // Generate slogan packets (IDS)
            foreach (var slogan in req.Slogans)
            {
                var (font, pos, speed) = GetSloganSettingsForExport(slogan.DisplayType, req.BoardSettings);
                var packet = GenerateSloganPacket(new SloganPacketRequest
                {
                    SloganText = slogan.SloganText,
                    BoardType = GetSloganBoardType(slogan.DisplayType),
                    DataSave = slogan.DataSave,
                    DataBitmap = false,
                    FontType = font,
                    Position = pos,
                    ScrollSpeed = speed
                });
                files.Add(new ExportFile { Name = $"{slogan.SloganIDName}.ids", Base64Data = Convert.ToBase64String(packet) });
                Console.WriteLine($"[.NET PacketEngine] Writing Slogan Display: {slogan.SloganIDName}.ids ({packet.Length} bytes)");
                sloganDisplayCount++;
            }

            Console.WriteLine($"[.NET PacketEngine] Writing Slogan Display: {sloganDisplayCount} records");

            int totalRecords = frontDisplayCount + sideDisplayCount + rearDisplayCount + stopDisplayCount + sloganDisplayCount;
            int totalFiles = files.Count;
            Console.WriteLine($"[.NET PacketEngine] Total display records: {totalRecords}");
            Console.WriteLine($"[.NET PacketEngine] Total files generated: {totalFiles}");

            return response;
        }

        /// <summary>
        /// Build languages for a specific board config (Front/Side/Rear).
        /// This overload allows building separate language lists per board type,
        /// matching Node.js routePacketBuilder.js:buildRouteLanguageArray() behavior.
        /// Per-field checkbox filtering: Only includes regional station data for fields
        /// whose checkboxes are checked (ChkReg1Src, ChkReg1Des, ChkReg1Via, ChkReg2Src, etc.),
        /// matching original .NET frmRouteConfig.cs behavior.
        /// 
        /// IMPORTANT: English block is written with full source/dest/via unconditionally.
        /// The original .NET (frmRouteConfig.cs:332-714) writes English first, then
        /// regional blocks follow independently. English is NEVER cleared when regional
        /// data exists.
        /// </summary>
        private static List<LanguageData> BuildLanguagesForExport(RouteExportItem route, BoardConfigExport? boardConfig)
        {
            var languages = new List<LanguageData>();

            // English defaults to ENABLED when boardConfig is null (matches Node.js: boardSettings?.chkEnglish !== false)
            var chkEnglish = boardConfig?.ChkEnglish != false;
            var chkReg1 = boardConfig?.ChkReg1 == true;
            var chkReg2 = boardConfig?.ChkReg2 == true;

            // Pre-compute regional station data with per-field checkbox filtering
            var reg1Src = boardConfig?.ChkReg1Src == true ? (route.Reg1SrcName ?? "") : "";
            var reg1Des = boardConfig?.ChkReg1Des == true ? (route.Reg1DesName ?? "") : "";
            var reg1Via = boardConfig?.ChkReg1Via == true ? (route.Reg1ViaName ?? "") : "";
            var reg2Src = boardConfig?.ChkReg2Src == true ? (route.Reg2SrcName ?? "") : "";
            var reg2Des = boardConfig?.ChkReg2Des == true ? (route.Reg2DesName ?? "") : "";
            var reg2Via = boardConfig?.ChkReg2Via == true ? (route.Reg2ViaName ?? "") : "";

            // English always uses full route names (matching original .NET frmRouteConfig.cs)
            string engSource = route.SrcName ?? "";
            string engDest = route.DesName ?? "";
            string engVia = route.ViaName ?? "";

            if (chkEnglish)
            {
                languages.Add(new LanguageData
                {
                    Code = "en",
                    RouteNo = route.RouteNo,
                    SourceStn = engSource,
                    DestStn = engDest,
                    ViaStn = engVia
                });
            }

            // Reg1: Always include when enabled, even with empty station data.
            if (chkReg1)
            {
                languages.Add(new LanguageData
                {
                    Code = "reg1",
                    RouteNo = route.RouteNo,
                    SourceStn = reg1Src,
                    DestStn = reg1Des,
                    ViaStn = reg1Via
                });
            }

            // Reg2: Always include when enabled, even with empty station data.
            if (chkReg2)
            {
                languages.Add(new LanguageData
                {
                    Code = "reg2",
                    RouteNo = route.RouteNo,
                    SourceStn = reg2Src,
                    DestStn = reg2Des,
                    ViaStn = reg2Via
                });
            }

            if (languages.Count == 0)
            {
                languages.Add(new LanguageData
                {
                    Code = "en",
                    RouteNo = route.RouteNo,
                    SourceStn = engSource,
                    DestStn = engDest,
                    ViaStn = engVia
                });
            }

            return languages;
        }

        private static void SetRegionalFontsForExport(BoardSettingsExport? settings)
        {
            // Apply Reg1 font config (languageNo=1) from database
            var reg1 = settings?.Reg1Font;
            if (reg1 != null && !string.IsNullOrEmpty(reg1.FullBoldFont))
            {
                string reg1HalfBold = reg1.HalfBoldFont ?? reg1.FullBoldFont;
                var fontInfo = new BrisPacketEngine.Services.FontBitmapService.RegLangFont
                {
                    full_bold_font = reg1.FullBoldFont,
                    full_bold_size = reg1.FullBoldSize,
                    full_bold_height = reg1.FullBoldHeight,
                    full_reg_font = reg1.FullRegFont ?? reg1.FullBoldFont,
                    full_reg_size = reg1.FullRegSize,
                    full_reg_height = reg1.FullRegHeight,
                    half_bold_font = reg1HalfBold,
                    half_bold_size = reg1.HalfBoldSize,
                    half_bold_height = reg1.HalfBoldHeight,
                    half_reg_font = reg1.HalfRegFont ?? reg1HalfBold,
                    half_reg_size = reg1.HalfRegSize,
                    half_reg_height = reg1.HalfRegHeight,
                    own_font = false,
                };
                FontBitmapService.SetFontNamesForLanguage(1, fontInfo);
                Console.WriteLine($"[.NET PacketEngine] Reg1 fonts set: bold={reg1.FullBoldFont},{reg1.FullBoldSize},{reg1.FullBoldHeight} reg={reg1.FullRegFont},{reg1.FullRegSize},{reg1.FullRegHeight}");
            }

            // Apply Reg2 font config (languageNo=2) from database
            var reg2 = settings?.Reg2Font;
            if (reg2 != null && !string.IsNullOrEmpty(reg2.FullBoldFont))
            {
                string reg2HalfBold = reg2.HalfBoldFont ?? reg2.FullBoldFont;
                var fontInfo2 = new BrisPacketEngine.Services.FontBitmapService.RegLangFont
                {
                    full_bold_font = reg2.FullBoldFont,
                    full_bold_size = reg2.FullBoldSize,
                    full_bold_height = reg2.FullBoldHeight,
                    full_reg_font = reg2.FullRegFont ?? reg2.FullBoldFont,
                    full_reg_size = reg2.FullRegSize,
                    full_reg_height = reg2.FullRegHeight,
                    half_bold_font = reg2HalfBold,
                    half_bold_size = reg2.HalfBoldSize,
                    half_bold_height = reg2.HalfBoldHeight,
                    half_reg_font = reg2.HalfRegFont ?? reg2HalfBold,
                    half_reg_size = reg2.HalfRegSize,
                    half_reg_height = reg2.HalfRegHeight,
                    own_font = false,
                };
                FontBitmapService.SetFontNamesForLanguage(2, fontInfo2);
                Console.WriteLine($"[.NET PacketEngine] Reg2 fonts set: bold={reg2.FullBoldFont},{reg2.FullBoldSize},{reg2.FullBoldHeight} reg={reg2.FullRegFont},{reg2.FullRegSize},{reg2.FullRegHeight}");
            }
        }

        private static List<LanguageData> BuildLanguagesForExport(RouteExportItem route, BoardSettingsExport? settings, List<StopExportItem>? stops)
        {
            // Only include language blocks for ENABLED languages.
            // Original .NET frmRouteConfig.cs:fill_data_up calculates language_cnt based on
            // enabled languages (chkEnglish, chkRegLang1, chkRegLang2). The firmware reads
            // exactly language_cnt blocks. When a language is disabled, it is NOT included.
            // Per-field filtering: Only include regional station data for fields whose
            // per-field checkboxes are checked (ChkReg1Src/ChkReg1Des/ChkReg1Via, etc.)
            // This matches frmRouteConfig.cs:332-343 (language_cnt) and per-field checks.
            //
            // IMPORTANT: English block is written with full source/dest/via unconditionally.
            // The original .NET (frmRouteConfig.cs:332-714) writes English first, then
            // regional blocks follow independently. English is NEVER cleared when regional
            // data exists.
            var languages = new List<LanguageData>();
            var front = settings?.Front;

            // CRITICAL FIX: English defaults to ENABLED (matches Node.js: boardSettings?.chkEnglish !== false)
            // When front settings are null (no board settings in DB), English should still be included.
            // This matches Node.js routePacketBuilder.js:44: const chkEnglish = boardSettings?.chkEnglish !== false;
            var chkEnglish = front?.ChkEnglish != false;  // defaults to true when null
            var chkReg1 = front?.ChkReg1 == true;
            var chkReg2 = front?.ChkReg2 == true;

            // Pre-populate FontNames[] with actual regional font names from DB
            SetRegionalFontsForExport(settings);

            // Pre-compute regional station data with per-field checkbox filtering
            var reg1Src = front?.ChkReg1Src == true ? (route.Reg1SrcName ?? "") : "";
            var reg1Des = front?.ChkReg1Des == true ? (route.Reg1DesName ?? "") : "";
            var reg1Via = front?.ChkReg1Via == true ? (route.Reg1ViaName ?? "") : "";
            var reg2Src = front?.ChkReg2Src == true ? (route.Reg2SrcName ?? "") : "";
            var reg2Des = front?.ChkReg2Des == true ? (route.Reg2DesName ?? "") : "";
            var reg2Via = front?.ChkReg2Via == true ? (route.Reg2ViaName ?? "") : "";

            // English always uses full route names (matching original .NET frmRouteConfig.cs)
            string engSource = route.SrcName ?? "";
            string engDest = route.DesName ?? "";
            string engVia = route.ViaName ?? "";

            // English (included when enabled, which is the default)
            if (chkEnglish)
            {
                languages.Add(new LanguageData
                {
                    Code = "en",
                    RouteNo = route.RouteNo,
                    SourceStn = engSource,
                    DestStn = engDest,
                    ViaStn = engVia
                });
            }

            // Reg1: Always include when enabled, even with empty station data.
            // Matches original .NET: when chkReg1 is checked, a language block is written
            // with zero-length placeholders (0x00, 0x00) for each empty field.
            if (chkReg1)
            {
                languages.Add(new LanguageData
                {
                    Code = "reg1",
                    RouteNo = route.RouteNo,
                    SourceStn = reg1Src,
                    DestStn = reg1Des,
                    ViaStn = reg1Via
                });
            }

            // Reg2: Always include when enabled, even with empty station data.
            // Matches original .NET: when chkReg2 is checked, a language block is written
            // with zero-length placeholders (0x00, 0x00) for each empty field.
            if (chkReg2)
            {
                languages.Add(new LanguageData
                {
                    Code = "reg2",
                    RouteNo = route.RouteNo,
                    SourceStn = reg2Src,
                    DestStn = reg2Des,
                    ViaStn = reg2Via
                });
            }

            // SAFETY FALLBACK: If no languages were included (all checkboxes false/null),
            // default to English to prevent generating empty packets with 0 language blocks.
            // This matches the behavior of GenerateRoutePacket's fallback for null Languages.
            if (languages.Count == 0)
            {
                languages.Add(new LanguageData
                {
                    Code = "en",
                    RouteNo = route.RouteNo,
                    SourceStn = engSource,
                    DestStn = engDest,
                    ViaStn = engVia
                });
                Console.WriteLine($"[.NET PacketEngine] WARNING: No languages enabled for route \"{route.RouteName}\", defaulting to English");
            }

            return languages;
        }

        /// <summary>
        /// Split a combined station name (e.g. "ECIL - Rampally") into individual station names
        /// that match entries in the station map. Supports " - " and " -" separators.
        /// Returns the original string if no known separator is found.
        /// </summary>
        private static List<string> SplitStationNames(string? combinedName, List<StopExportItem>? stops)
        {
            if (string.IsNullOrEmpty(combinedName) || stops == null)
                return new List<string> { combinedName ?? "" };

            // Try " - " first, then " -"
            string[] parts;
            if (combinedName.Contains(" - "))
                parts = combinedName.Split(new[] { " - " }, StringSplitOptions.RemoveEmptyEntries);
            else if (combinedName.Contains(" -"))
                parts = combinedName.Split(new[] { " -" }, StringSplitOptions.RemoveEmptyEntries);
            else
                return new List<string> { combinedName.Trim() };

            // Filter: keep only parts that have a match in the station map
            var matchedParts = new List<string>();
            foreach (var part in parts.Select(p => p.Trim()).Where(p => !string.IsNullOrEmpty(p)))
            {
                var match = stops.FirstOrDefault(s => s.StopName.Equals(part, StringComparison.OrdinalIgnoreCase));
                if (match != null)
                    matchedParts.Add(part);
            }

            // If no parts matched, return the original (best effort)
            return matchedParts.Count > 0 ? matchedParts : new List<string> { combinedName.Trim() };
        }

        private static byte[] GenerateRoutePacketFromExport(RouteExportItem route, byte boardType, BoardConfigExport? boardSettings, List<LanguageData> languages)
        {
            var settings = boardSettings ?? new BoardConfigExport();
            return GenerateRoutePacket(new RoutePacketRequest
            {
                RouteNo = route.RouteNo,
                SourceStn = route.SrcName,
                DestStn = route.DesName,
                ViaStn = route.ViaName,
                BoardType = boardType,
                DataSave = route.DataSave,
                DataBitmap = route.DataBitmap,  // matches original .NET: objDisStruct[0].data_bitmap
                RouteFont = settings.RouteFont,
                RoutePos = settings.RoutePos,
                RouteSpeed = settings.RouteSpeed,
                SrcFont = settings.SrcFont,
                SrcPos = settings.SrcPos,
                SrcSpeed = settings.SrcSpeed,
                DesFont = settings.DesFont,
                DesPos = settings.DesPos,
                DesSpeed = settings.DesSpeed,
                ViaFont = settings.ViaFont,
                ViaPos = settings.ViaPos,
                ViaSpeed = settings.ViaSpeed,
                Languages = languages.ToArray()
            });
        }

        private static byte[] GenerateCurPacketForExport(string stopName, string nextStopName,
            string? reg1StopName, string? reg2StopName,
            byte fontType, byte position, byte scrollSpeed,
            bool reg1Enabled, bool reg2Enabled,
            byte reg1Font, byte reg1Pos, byte reg1Speed,
            byte reg2Font, byte reg2Pos, byte reg2Speed)
        {
            return GenerateCurPacket(new CurPacketRequest
            {
                StopName = stopName,
                NextStopName = nextStopName,
                Reg1StopName = reg1StopName ?? "",
                Reg2StopName = reg2StopName ?? "",
                EngEnabled = true,
                Reg1Enabled = reg1Enabled,
                Reg2Enabled = reg2Enabled,
                FontType = fontType,
                Position = position,
                ScrollSpeed = scrollSpeed,
                Reg1FontType = reg1Font,
                Reg1Position = reg1Pos,
                Reg1ScrollSpeed = reg1Speed,
                Reg2FontType = reg2Font,
                Reg2Position = reg2Pos,
                Reg2ScrollSpeed = reg2Speed
            });
        }

        private static (byte Font, byte Pos, byte Speed) GetSloganSettingsForExport(string displayType, BoardSettingsExport? settings)
        {
            bool useFront = settings?.Front != null && displayType != "internal";
            if (!useFront)
                return (
                    settings?.Internal?.Line1Font ?? 2,
                    settings?.Internal?.Line1Pos ?? 0,
                    settings?.Internal?.Line1Speed ?? 8);
            return (
                settings?.Front?.SrcFont ?? 2,
                settings?.Front?.SrcPos ?? 0,
                settings?.Front?.SrcSpeed ?? 8);
        }

        private static byte GetSloganBoardType(string displayType) => displayType switch
        {
            "front" => PacketConstants.FRONT_DB,
            "rear" => PacketConstants.REAR_DB,
            "side" => PacketConstants.SIDE_DB,
            _ => PacketConstants.INTERNAL_DB
        };

        public static ValidateResponse ValidatePackets(string hexPacket1, string hexPacket2)
        {
            var bytes1 = HexToBytes(hexPacket1);
            var bytes2 = HexToBytes(hexPacket2);
            var differences = new List<object>();
            bool match = bytes1.Length == bytes2.Length;
            int minLen = Math.Min(bytes1.Length, bytes2.Length);
            for (int i = 0; i < minLen; i++)
            {
                if (bytes1[i] != bytes2[i])
                {
                    differences.Add(new { ByteIndex = i, Expected = $"0x{bytes1[i]:X2}", Actual = $"0x{bytes2[i]:X2}" });
                    match = false;
                }
            }
            return new ValidateResponse { Match = match, Differences = differences };
        }
        private static void ComputeChecksum(byte[] buffer, int length)
        {
            int CRCITTSum = 0xFFFF;
            int index = 2;
            while (index < (length - 2))
            {
                int ByteValue = buffer[index] << 8;
                for (int bitindex = 0; bitindex < 8; bitindex++)
                {
                    if (((CRCITTSum ^ ByteValue) & 0x8000) != 0)
                        CRCITTSum = (CRCITTSum << 1) ^ 0x1021;
                    else
                        CRCITTSum <<= 1;
                    ByteValue <<= 1;
                }
                index++;
            }
            CRCITTSum &= 0xFFFF;
            buffer[length - 2] = (byte)((CRCITTSum >> 8) & 0xFF);
            buffer[length - 1] = (byte)(CRCITTSum & 0xFF);
        }
        /// <summary>
        /// Encode route number based on encoding mode.
        /// For ASCII mode (English): extracts low bytes from UTF-16.
        /// For bitmap mode (Reg1/Reg2): renders to bitmap or uses embedded font bitmaps.
        /// Handles fixed positions (3,7,11) by splitting and interleaving.
        /// </summary>
        private static byte[] EncodeRouteNumber(string routeNo, byte fontType, byte position, bool useBitmap)
        {
            if (string.IsNullOrEmpty(routeNo)) return Array.Empty<byte>();
            bool isFixed = position == 3 || position == 7 || position == 11;
            if (isFixed)
            {
                var parts = SplitRouteNumber(routeNo.Trim());
                if (parts == null) return Array.Empty<byte>();
                if (string.IsNullOrEmpty(parts.Value.Part1)) return Array.Empty<byte>();
                if (string.IsNullOrEmpty(parts.Value.Part2))
                    return useBitmap ? FontBitmapService.EncodeTextToBitmap(parts.Value.Part1, fontType) : FontBitmapService.EncodeTextToAscii(parts.Value.Part1);
                if (useBitmap)
                {
                    var b1 = FontBitmapService.EncodeTextToBitmap(parts.Value.Part1, fontType);
                    var b2 = FontBitmapService.EncodeTextToBitmap(parts.Value.Part2, fontType);
                    return InterleaveBitmaps(b1, b2);
                }
                return FontBitmapService.EncodeTextToAscii(parts.Value.Part1 + parts.Value.Part2);
            }
            return useBitmap ? FontBitmapService.EncodeTextToBitmap(routeNo.Trim(), fontType) : FontBitmapService.EncodeTextToAscii(routeNo.Trim());
        }
        private static (string Part1, string Part2)? SplitRouteNumber(string routeNo)
        {
            if (string.IsNullOrEmpty(routeNo)) return null;
            var slashParts = routeNo.Split('/');
            if (slashParts.Length >= 2) return (slashParts[0].Trim(), string.Join("/", slashParts.Skip(1)).Trim());
            var spaceParts = routeNo.Split(' ');
            if (spaceParts.Length >= 2)
            {
                int numEnd = -1;
                for (int i = 0; i < spaceParts.Length; i++)
                    if (spaceParts[i].Length > 0 && char.IsLetter(spaceParts[i][0])) { numEnd = i; break; }
                if (numEnd > 0) return (string.Join(" ", spaceParts.Take(numEnd)).Trim(), string.Join(" ", spaceParts.Skip(numEnd)).Trim());
                return (spaceParts[0].Trim(), string.Join(" ", spaceParts.Skip(1)).Trim());
            }
            return (routeNo, string.Empty);
        }
        private static byte[] InterleaveBitmaps(byte[] b1, byte[] b2)
        {
            int maxLen = Math.Max(b1.Length, b2.Length);
            var result = new byte[maxLen * 2];
            for (int i = 0; i < maxLen; i++)
            {
                result[i * 2] = i < b1.Length ? b1[i] : (byte)0;
                result[i * 2 + 1] = i < b2.Length ? b2[i] : (byte)0;
            }
            return result;
        }
        private static void WriteUInt16BigEndian(byte[] buffer, int offset, int value)
        {
            buffer[offset] = (byte)((value >> 8) & 0xFF);
            buffer[offset + 1] = (byte)(value & 0xFF);
        }

        /// <summary>
        /// Writes the standard packet header (bytes 0-6): AA CC [len] [len] SRC DES FC.
        /// Length bytes are written later when data size is known.
        /// </summary>
        private static void WritePacketHeader(byte[] buffer, byte destAddr)
        {
            buffer[PacketConstants.HEADER_BYTE1] = PacketConstants.HEADER1;
            buffer[PacketConstants.HEADER_BYTE2] = PacketConstants.HEADER2;
            buffer[PacketConstants.SRC_ADDR_BYTE] = PacketConstants.VMU_ADDR;
            buffer[PacketConstants.DES_ADDR_BYTE] = destAddr;
            buffer[PacketConstants.FC_BYTE] = PacketConstants.DATA_PKT;
        }

        private static int GetDestAddress(byte boardType) => boardType switch
        {
            PacketConstants.FRONT_DB => PacketConstants.FD_ADDR,
            PacketConstants.SIDE_DB => PacketConstants.SD_ADDR,
            PacketConstants.REAR_DB => PacketConstants.RD_ADDR,
            PacketConstants.INTERNAL_DB => PacketConstants.ID_ADDR,
            _ => PacketConstants.FD_ADDR
        };
        private static int GetDestAddressForSlogan(byte boardType) => boardType switch
        {
            0 => PacketConstants.FD_ADDR,
            1 => PacketConstants.RD_ADDR,
            2 => PacketConstants.SD_ADDR,
            _ => PacketConstants.ID_ADDR
        };
        private static byte[] HexToBytes(string hex)
        {
            hex = hex.Replace(" ", "").Replace("0x", "");
            var result = new byte[hex.Length / 2];
            for (int i = 0; i < result.Length; i++)
                result[i] = Convert.ToByte(hex.Substring(i * 2, 2), 16);
            return result;
        }
    }
    public class ValidateResponse
    {
        public bool Match { get; set; }
        public List<object> Differences { get; set; } = new();
    }
}
