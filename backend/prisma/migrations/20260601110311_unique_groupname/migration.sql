/*
  Warnings:

  - The `Latitude` column on the `tbl_stationdetails` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `Longitude` column on the `tbl_stationdetails` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[GroupName]` on the table `tbl_groupdetails` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "tbl_stationdetails" ADD COLUMN     "IsActive" BOOLEAN NOT NULL DEFAULT true,
DROP COLUMN "Latitude",
ADD COLUMN     "Latitude" DOUBLE PRECISION,
DROP COLUMN "Longitude",
ADD COLUMN     "Longitude" DOUBLE PRECISION;

-- CreateIndex
CREATE UNIQUE INDEX "tbl_groupdetails_GroupName_key" ON "tbl_groupdetails"("GroupName");
