/*
  Warnings:

  - You are about to drop the column `VoiceFile` on the `tbl_busstoplatlong` table. All the data in the column will be lost.
  - The primary key for the `tbl_defcurnxtarrstops` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `tbl_defcurnxtarrstops` table. All the data in the column will be lost.
  - The primary key for the `tbl_groupdetails` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `tbl_groupdetails` table. All the data in the column will be lost.
  - You are about to drop the column `DisplayOrder` on the `tbl_routedetails` table. All the data in the column will be lost.
  - You are about to drop the column `IsActive` on the `tbl_routedetails` table. All the data in the column will be lost.
  - You are about to drop the column `SrcDesViaType` on the `tbl_routedetails` table. All the data in the column will be lost.
  - The primary key for the `tbl_stopdetails` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `tbl_stopdetails` table. All the data in the column will be lost.
  - You are about to drop the `tbl_slogandetails` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tbl_specialmessages` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tbl_stationdetails` table. If the table is not empty, all the data it contains will be lost.
  - Made the column `EngCurStop` on table `tbl_defcurnxtarrstops` required. This step will fail if there are existing NULL values in that column.
  - Made the column `GroupName` on table `tbl_groupdetails` required. This step will fail if there are existing NULL values in that column.
  - Made the column `StopName` on table `tbl_stopdetails` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "tbl_gpsdatainfo" DROP CONSTRAINT "tbl_gpsdatainfo_RouteName_fkey";

-- DropIndex
DROP INDEX "tbl_groupdetails_GroupName_key";

-- AlterTable
ALTER TABLE "tbl_busstoplatlong" DROP COLUMN "VoiceFile";

-- AlterTable
ALTER TABLE "tbl_defcurnxtarrstops" DROP CONSTRAINT "tbl_defcurnxtarrstops_pkey",
DROP COLUMN "id",
ALTER COLUMN "EngCurStop" SET NOT NULL,
ADD CONSTRAINT "tbl_defcurnxtarrstops_pkey" PRIMARY KEY ("EngCurStop");

-- AlterTable
ALTER TABLE "tbl_groupdetails" DROP CONSTRAINT "tbl_groupdetails_pkey",
DROP COLUMN "id",
ALTER COLUMN "GroupName" SET NOT NULL,
ADD CONSTRAINT "tbl_groupdetails_pkey" PRIMARY KEY ("GroupName");

-- AlterTable
ALTER TABLE "tbl_routedetails" DROP COLUMN "DisplayOrder",
DROP COLUMN "IsActive",
DROP COLUMN "SrcDesViaType";

-- AlterTable
ALTER TABLE "tbl_stopdetails" DROP CONSTRAINT "tbl_stopdetails_pkey",
DROP COLUMN "id",
ALTER COLUMN "StopName" SET NOT NULL,
ADD CONSTRAINT "tbl_stopdetails_pkey" PRIMARY KEY ("StopName");

-- DropTable
DROP TABLE "tbl_slogandetails";

-- DropTable
DROP TABLE "tbl_specialmessages";

-- DropTable
DROP TABLE "tbl_stationdetails";
