/*
  Warnings:

  - You are about to drop the `tbl_defscurnxtarrlabels` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "tbl_defscurnxtarrlabels";

-- CreateTable
CREATE TABLE "tbl_defstoplabels" (
    "LanguageCode" TEXT NOT NULL,
    "LabelType" TEXT NOT NULL,
    "EnglishLabel" TEXT,
    "Regional1Label" TEXT,
    "Regional2Label" TEXT,

    CONSTRAINT "tbl_defstoplabels_pkey" PRIMARY KEY ("LanguageCode","LabelType")
);
