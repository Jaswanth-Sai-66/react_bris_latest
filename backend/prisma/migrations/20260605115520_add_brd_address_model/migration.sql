-- CreateTable
CREATE TABLE "tbl_brdaddress" (
    "Id" SERIAL NOT NULL,
    "GroupId" TEXT NOT NULL,
    "BusType" INTEGER NOT NULL DEFAULT 0,
    "FdAddr" TEXT NOT NULL DEFAULT '2',
    "SdAddr" TEXT NOT NULL DEFAULT '3',
    "RdAddr" TEXT NOT NULL DEFAULT '4',
    "IdAddr" TEXT NOT NULL DEFAULT '5',
    "SdArtAddr" TEXT,
    "IdArtAddr" TEXT,
    "CreatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "UpdatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tbl_brdaddress_pkey" PRIMARY KEY ("Id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_brdaddress_GroupId_key" ON "tbl_brdaddress"("GroupId");
