/*
  Warnings:

  - You are about to drop the column `SrcDesViaType` on the `tbl_frontdisplayboarddetails` table. All the data in the column will be lost.
  - You are about to drop the column `SrcDesViaType` on the `tbl_internaldisplayboarddetails` table. All the data in the column will be lost.
  - You are about to drop the column `SrcDesViaType` on the `tbl_reardisplayboarddetails` table. All the data in the column will be lost.
  - You are about to drop the column `SrcDesViaType` on the `tbl_sidedisplayboarddetails` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tbl_frontdisplayboarddetails" DROP COLUMN "SrcDesViaType";

-- AlterTable
ALTER TABLE "tbl_internaldisplayboarddetails" DROP COLUMN "SrcDesViaType";

-- AlterTable
ALTER TABLE "tbl_reardisplayboarddetails" DROP COLUMN "SrcDesViaType";

-- AlterTable
ALTER TABLE "tbl_routedetails" ADD COLUMN     "SrcDesViaType" TEXT NOT NULL DEFAULT 'src';

-- AlterTable
ALTER TABLE "tbl_sidedisplayboarddetails" DROP COLUMN "SrcDesViaType";
