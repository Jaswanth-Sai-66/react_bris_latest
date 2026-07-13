namespace BrisPacketEngine.Models
{
    public class RoutePacketRequest
    {
        public string RouteNo { get; set; } = "";
        public string SourceStn { get; set; } = "";
        public string DestStn { get; set; } = "";
        public string ViaStn { get; set; } = "";
        public byte BoardType { get; set; }
        public byte RouteFont { get; set; } = 0;   // FONT_16_REGULAR (matches original .NET default)
        public byte RoutePos { get; set; } = 0;    // SCR_FULL (matches original .NET default)
        public byte RouteSpeed { get; set; } = 8;  // DEFAULT_SCR_SPEED_FD_SD_RD
        public byte SrcFont { get; set; } = 0;     // FONT_16_REGULAR (matches original .NET default)
        public byte SrcPos { get; set; } = 0;      // SCR_FULL (matches original .NET default)
        public byte SrcSpeed { get; set; } = 8;    // DEFAULT_SCR_SPEED_FD_SD_RD
        public byte DesFont { get; set; } = 0;     // FONT_16_REGULAR (matches original .NET default)
        public byte DesPos { get; set; } = 0;      // SCR_FULL (matches original .NET default)
        public byte DesSpeed { get; set; } = 8;    // DEFAULT_SCR_SPEED_FD_SD_RD
        public byte ViaFont { get; set; } = 0;     // FONT_16_REGULAR (matches original .NET default)
        public byte ViaPos { get; set; } = 0;      // SCR_FULL (matches original .NET default)
        public byte ViaSpeed { get; set; } = 8;    // DEFAULT_SCR_SPEED_FD_SD_RD
        public bool DataSave { get; set; } = true;
        public bool DataBitmap { get; set; }
        public LanguageData[]? Languages { get; set; }
    }

    public class LanguageData
    {
        public string Code { get; set; } = "en";
        public string? RouteNo { get; set; }
        public string? SourceStn { get; set; }
        public string? DestStn { get; set; }
        public string? ViaStn { get; set; }
    }

    public class SloganPacketRequest
    {
        public string SloganText { get; set; } = "";
        public byte BoardType { get; set; }
        public byte FontType { get; set; } = 2;
        public byte Position { get; set; }
        public byte ScrollSpeed { get; set; } = 8;
        public bool DataSave { get; set; } = true;
        public bool DataBitmap { get; set; }
    }

    public class CurPacketRequest
    {
        public string StopName { get; set; } = "";
        public string NextStopName { get; set; } = "";
        public byte FontType { get; set; } = 2;
        public byte Position { get; set; }
        public byte ScrollSpeed { get; set; } = 8;
        // Regional language support
        public string? Reg1StopName { get; set; }
        public string? Reg2StopName { get; set; }
        public bool EngEnabled { get; set; } = true;
        public bool Reg1Enabled { get; set; }
        public bool Reg2Enabled { get; set; }
        public byte? Reg1FontType { get; set; }
        public byte? Reg1Position { get; set; }
        public byte? Reg1ScrollSpeed { get; set; }
        public byte? Reg2FontType { get; set; }
        public byte? Reg2Position { get; set; }
        public byte? Reg2ScrollSpeed { get; set; }
    }

    // ============================================
    // Bulk Export Request Models
    // ============================================

    public class BulkExportRequest
    {
        public List<RouteExportItem> Routes { get; set; } = new();
        public List<StopExportItem> Stops { get; set; } = new();
        public List<SloganExportItem> Slogans { get; set; } = new();
        public BoardSettingsExport? BoardSettings { get; set; }
    }

    public class BoardSettingsExport
    {
        public BoardConfigExport? Front { get; set; }
        public BoardConfigExport? Side { get; set; }
        public BoardConfigExport? Rear { get; set; }
        public InternalBoardConfigExport? Internal { get; set; }
        public LanguageFontConfig? Reg1Font { get; set; }
        public LanguageFontConfig? Reg2Font { get; set; }
    }

    /// <summary>
    /// Font configuration for a regional language (from tbl_languagedetails).
    /// Maps to LanguageDetail font fields: lang1FullBoldFont, lang1FullRegFont, etc.
    /// </summary>
    public class LanguageFontConfig
    {
        public string? FullBoldFont { get; set; }
        public int FullBoldSize { get; set; }
        public int FullBoldHeight { get; set; }
        public string? FullRegFont { get; set; }
        public int FullRegSize { get; set; }
        public int FullRegHeight { get; set; }
        public string? HalfBoldFont { get; set; }
        public int HalfBoldSize { get; set; }
        public int HalfBoldHeight { get; set; }
        public string? HalfRegFont { get; set; }
        public int HalfRegSize { get; set; }
        public int HalfRegHeight { get; set; }
    }

    public class BoardConfigExport
    {
        public bool DataSave { get; set; }
        public bool ChkEnglish { get; set; } = true;
        public bool ChkReg1 { get; set; }
        public bool ChkReg2 { get; set; }
        public bool ChkReg1Src { get; set; }
        public bool ChkReg1Des { get; set; }
        public bool ChkReg1Via { get; set; }
        public bool ChkReg2Src { get; set; }
        public bool ChkReg2Des { get; set; }
        public bool ChkReg2Via { get; set; }
        public byte RouteFont { get; set; } = 0;   // FONT_16_REGULAR (matches original .NET default)
        public byte RoutePos { get; set; } = 0;    // SCR_FULL (matches original .NET default)
        public byte RouteSpeed { get; set; } = 8;  // DEFAULT_SCR_SPEED_FD_SD_RD
        public byte SrcFont { get; set; } = 0;     // FONT_16_REGULAR (matches original .NET default)
        public byte SrcPos { get; set; } = 0;      // SCR_FULL (matches original .NET default)
        public byte SrcSpeed { get; set; } = 8;    // DEFAULT_SCR_SPEED_FD_SD_RD
        public byte DesFont { get; set; } = 0;     // FONT_16_REGULAR (matches original .NET default)
        public byte DesPos { get; set; } = 0;      // SCR_FULL (matches original .NET default)
        public byte DesSpeed { get; set; } = 8;    // DEFAULT_SCR_SPEED_FD_SD_RD
        public byte ViaFont { get; set; } = 0;     // FONT_16_REGULAR (matches original .NET default)
        public byte ViaPos { get; set; } = 0;      // SCR_FULL (matches original .NET default)
        public byte ViaSpeed { get; set; } = 8;    // DEFAULT_SCR_SPEED_FD_SD_RD
    }

    public class InternalBoardConfigExport
    {
        public byte Line1Font { get; set; } = 2;
        public byte Line1Pos { get; set; }
        public byte Line1Speed { get; set; } = 8;
        public bool ChkLang2 { get; set; }
        public bool ChkLang3 { get; set; }
        public byte? Reg1Font { get; set; }
        public byte? Reg1Pos { get; set; }
        public byte? Reg1Speed { get; set; }
        public byte? Reg2Font { get; set; }
        public byte? Reg2Pos { get; set; }
        public byte? Reg2Speed { get; set; }
    }

    public class RouteExportItem
    {
        public string RouteName { get; set; } = "";
        public string RouteNo { get; set; } = "";
        public string SrcName { get; set; } = "";
        public string DesName { get; set; } = "";
        public string ViaName { get; set; } = "";
        public string? Reg1SrcName { get; set; }
        public string? Reg1DesName { get; set; }
        public string? Reg1ViaName { get; set; }
        public string? Reg2SrcName { get; set; }
        public string? Reg2DesName { get; set; }
        public string? Reg2ViaName { get; set; }
        public bool DataSave { get; set; }
        public bool DataBitmap { get; set; }
        public int? SrcDesViaType { get; set; }
    }

    public class StopExportItem
    {
        public string StopName { get; set; } = "";
        public string? Reg1StopName { get; set; }
        public string? Reg2StopName { get; set; }
        public string FileName { get; set; } = "";
    }

    public class SloganExportItem
    {
        public string SloganIDName { get; set; } = "";
        public string SloganText { get; set; } = "";
        public string DisplayType { get; set; } = "internal";
        public bool DataSave { get; set; }
    }
}