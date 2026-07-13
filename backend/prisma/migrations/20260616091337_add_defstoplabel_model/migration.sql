-- CreateTable
CREATE TABLE "tbl_defscurnxtarrlabels" (
    "LanguageCode" TEXT NOT NULL DEFAULT 'en',
    "LabelType" TEXT NOT NULL,
    "EnglishLabel" TEXT,
    "Regional1Label" TEXT,
    "Regional2Label" TEXT,

    CONSTRAINT "tbl_defscurnxtarrlabels_pkey" PRIMARY KEY ("LanguageCode","LabelType")
);
