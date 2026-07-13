namespace BrisPacketEngine.Data
{
    public static class PacketConstants
    {
        // Header constants
        public const byte HEADER1 = 0xAA;
        public const byte HEADER2 = 0xCC;

        // Address constants
        public const byte VMU_ADDR = 1;
        public const byte FD_ADDR = 2;
        public const byte SD_ADDR = 3;
        public const byte RD_ADDR = 4;
        public const byte ID_ADDR = 5;

        // Packet constants
        public const byte DATA_PKT = 0x80;

        // Byte offsets
        public const byte HEADER_BYTE1 = 0;
        public const byte HEADER_BYTE2 = 1;
        public const byte PKT_LEN_MSB_BYTE = 2;
        public const byte PKT_LEN_LSB_BYTE = 3;
        public const byte SRC_ADDR_BYTE = 4;
        public const byte DES_ADDR_BYTE = 5;
        public const byte FC_BYTE = 6;
        public const byte DATA_BYTE = 7;

        // Board types
        public const byte FRONT_DB = 0;
        public const byte SIDE_DB = 1;
        public const byte REAR_DB = 2;
        public const byte INTERNAL_DB = 3;

        // Font types
        public const byte FONT_16_REGULAR = 0;
        public const byte FONT_16_BOLD = 1;
        public const byte FONT_8_REGULAR = 2;
        public const byte FONT_8_BOLD = 3;
        public const byte FONT_5_REGULAR = 4;
        public const byte FONT_5_BOLD = 5;

        // Position constants
        public const byte SCR_FULL = 0;
        public const byte SCR_UPR = 1;
        public const byte SCR_LOW = 2;
        public const byte FXD_FULL = 3;
        public const byte FXD_UPR = 4;
        public const byte FXD_LOW = 5;
        public const byte ALTER_FULL = 6;
        public const byte ALTER_UPR = 7;
        public const byte ALTER_LOW = 8;
        public const byte FLASH_FULL = 9;
        public const byte FLASH_UPR = 10;
        public const byte FLASH_LOW = 11;

        public const byte ROUTE_CTR_FULL = 8;

        public const byte VIA_FULL = 0;
        public const byte VIA_UPR = 1;
        public const byte VIA_LOW = 2;

        // Speed constants
        public const byte DEFAULT_SCR_SPEED = 8;

        // Buffer sizes
        public const int MAX_PKT_BUFFER_SIZE = 40000;
        public const int MAX_CHARS_LEN_SRC_DES = 100;
        public const int MAX_CHARS_LEN_VIA = 550;
    }
}