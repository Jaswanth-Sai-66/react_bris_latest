-- AlterTable
ALTER TABLE "tbl_frontdisplayboarddetails" ADD COLUMN     "SrcDesViaType" TEXT NOT NULL DEFAULT 'src';

-- AlterTable
ALTER TABLE "tbl_internaldisplayboarddetails" ADD COLUMN     "SrcDesViaType" TEXT NOT NULL DEFAULT 'src';

-- AlterTable
ALTER TABLE "tbl_reardisplayboarddetails" ADD COLUMN     "SrcDesViaType" TEXT NOT NULL DEFAULT 'src';

-- AlterTable
ALTER TABLE "tbl_sidedisplayboarddetails" ADD COLUMN     "SrcDesViaType" TEXT NOT NULL DEFAULT 'src';
