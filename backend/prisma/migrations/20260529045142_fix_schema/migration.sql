/*
  Warnings:

  - The primary key for the `tbl_slogandetails` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `EnglishSlogan` on the `tbl_slogandetails` table. All the data in the column will be lost.
  - You are about to drop the column `Reg1Language` on the `tbl_slogandetails` table. All the data in the column will be lost.
  - You are about to drop the column `Reg1Slogan` on the `tbl_slogandetails` table. All the data in the column will be lost.
  - You are about to drop the column `Reg2Language` on the `tbl_slogandetails` table. All the data in the column will be lost.
  - You are about to drop the column `Reg2Slogan` on the `tbl_slogandetails` table. All the data in the column will be lost.
  - Added the required column `ModifiedDate` to the `tbl_slogandetails` table without a default value. This is not possible if the table is not empty.
  - Added the required column `SloganText` to the `tbl_slogandetails` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tbl_slogandetails" DROP CONSTRAINT "tbl_slogandetails_pkey",
DROP COLUMN "EnglishSlogan",
DROP COLUMN "Reg1Language",
DROP COLUMN "Reg1Slogan",
DROP COLUMN "Reg2Language",
DROP COLUMN "Reg2Slogan",
ADD COLUMN     "CreatedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "DisplayOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "DisplayType" TEXT NOT NULL DEFAULT 'front',
ADD COLUMN     "GroupId" TEXT,
ADD COLUMN     "IsActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "ModifiedDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "RouteName" TEXT,
ADD COLUMN     "SloganText" TEXT NOT NULL,
ALTER COLUMN "SloganId" DROP DEFAULT,
ALTER COLUMN "SloganId" SET DATA TYPE TEXT,
ADD CONSTRAINT "tbl_slogandetails_pkey" PRIMARY KEY ("SloganId");
DROP SEQUENCE "tbl_slogandetails_SloganId_seq";
