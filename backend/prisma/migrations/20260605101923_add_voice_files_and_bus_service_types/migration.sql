-- AlterTable
ALTER TABLE "tbl_busstoplatlong" ADD COLUMN     "VoiceFile" TEXT;

-- CreateTable
CREATE TABLE "tbl_voicefiles" (
    "Id" SERIAL NOT NULL,
    "StationName" TEXT NOT NULL,
    "VoiceFileName" TEXT NOT NULL,
    "IsMapped" BOOLEAN NOT NULL DEFAULT true,
    "CreatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP(3) NOT NULL,
    "RouteName" TEXT,
    "Language" TEXT,
    "FileSize" INTEGER,
    "FileType" TEXT,
    "VoiceType" TEXT,
    "VoiceSourceType" TEXT,
    "IsActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tbl_voicefiles_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "tbl_busservicetypes" (
    "ServiceTypeId" SERIAL NOT NULL,
    "ServiceType" TEXT NOT NULL,
    "IsMapped" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tbl_busservicetypes_pkey" PRIMARY KEY ("ServiceTypeId")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_voicefiles_StationName_VoiceFileName_key" ON "tbl_voicefiles"("StationName", "VoiceFileName");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_busservicetypes_ServiceType_key" ON "tbl_busservicetypes"("ServiceType");
