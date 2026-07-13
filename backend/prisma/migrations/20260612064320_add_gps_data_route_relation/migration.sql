-- AddForeignKey
ALTER TABLE "tbl_gpsdatainfo" ADD CONSTRAINT "tbl_gpsdatainfo_RouteName_fkey" FOREIGN KEY ("RouteName") REFERENCES "tbl_routedetails"("RouteName") ON DELETE CASCADE ON UPDATE CASCADE;
