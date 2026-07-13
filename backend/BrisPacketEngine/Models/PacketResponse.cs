namespace BrisPacketEngine.Models
{
    public class PacketResponse
    {
        public string PacketType { get; set; } = "";
        public int Length { get; set; }
        public string Base64Packet { get; set; } = "";
        public string? HexDump { get; set; }
    }

    public class BulkExportResponse
    {
        public List<ExportFile> Files { get; set; } = new();
        public int FileCount => Files.Count;
    }

    public class ExportFile
    {
        public string Name { get; set; } = "";
        public string Base64Data { get; set; } = "";
    }
}