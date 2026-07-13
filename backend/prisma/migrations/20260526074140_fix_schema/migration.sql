-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'user',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_routedetails" (
    "RouteName" TEXT NOT NULL,
    "Reg1RouteName" TEXT,
    "Reg2RouteName" TEXT,
    "SrcName" TEXT,
    "DesName" TEXT,
    "ViaName" TEXT,
    "DataSave" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_routedetails_pkey" PRIMARY KEY ("RouteName")
);

-- CreateTable
CREATE TABLE "tbl_stationdetails" (
    "StationId" TEXT NOT NULL,
    "StationName" TEXT NOT NULL,
    "RouteName" TEXT,
    "Reg1StationName" TEXT,
    "Reg2StationName" TEXT,
    "Latitude" TEXT,
    "Longitude" TEXT,
    CONSTRAINT "tbl_stationdetails_pkey" PRIMARY KEY ("StationId")
);

-- CreateTable
CREATE TABLE "tbl_busstoplatlong" (
    "StopId" TEXT NOT NULL,
    "StopName" TEXT NOT NULL,
    "Latitude" TEXT NOT NULL,
    "LatitudeDir" TEXT,
    "Longitude" TEXT NOT NULL,
    "LogitudeDir" TEXT,
    CONSTRAINT "tbl_busstoplatlong_pkey" PRIMARY KEY ("StopId")
);

-- CreateTable
CREATE TABLE "tbl_languagedetails" (
    "LanguageName" TEXT NOT NULL,
    "LanguageCode" TEXT,
    "IsDefault" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_languagedetails_pkey" PRIMARY KEY ("LanguageName")
);

-- CreateTable
CREATE TABLE "tbl_defcurnxtarrstops" (
    "id" SERIAL NOT NULL,
    "EngCurStop" TEXT,
    "Reg1CurStop" TEXT,
    "Reg2CurStop" TEXT,
    "EngNxtStop" TEXT,
    "Reg1NxtStop" TEXT,
    "Reg2NxtStop" TEXT,
    "EngArrStop" TEXT,
    "Reg1ArrStop" TEXT,
    "Reg2ArrStop" TEXT,
    CONSTRAINT "tbl_defcurnxtarrstops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_frontdisplayboarddetails" (
    "id" SERIAL NOT NULL,
    "ChkRoute" BOOLEAN,
    "ChkSrc" BOOLEAN NOT NULL DEFAULT true,
    "ChkDes" BOOLEAN NOT NULL DEFAULT true,
    "ChkVia" BOOLEAN NOT NULL DEFAULT true,
    "ChkSrcScroll" BOOLEAN NOT NULL DEFAULT true,
    "ChkDesScroll" BOOLEAN NOT NULL DEFAULT true,
    "ChkViaScroll" BOOLEAN NOT NULL DEFAULT true,
    "RoutePos" INTEGER NOT NULL DEFAULT 0,
    "RouteFont" INTEGER NOT NULL DEFAULT 1,
    "RouteSpeed" INTEGER NOT NULL DEFAULT 1,
    "SrcPos" INTEGER NOT NULL DEFAULT 1,
    "SrcFont" INTEGER NOT NULL DEFAULT 1,
    "SrcSpeed" INTEGER NOT NULL DEFAULT 1,
    "DesPos" INTEGER NOT NULL DEFAULT 0,
    "DesFont" INTEGER NOT NULL DEFAULT 0,
    "DesSpeed" INTEGER NOT NULL DEFAULT 0,
    "ViaPos" INTEGER NOT NULL DEFAULT 0,
    "ViaFont" INTEGER NOT NULL DEFAULT 0,
    "ViaSpeed" INTEGER NOT NULL DEFAULT 0,
    "RouteNo" TEXT,
    "DefaultSettings" BOOLEAN NOT NULL DEFAULT false,
    "GroupId" TEXT,
    "ChkReg1Route" BOOLEAN NOT NULL DEFAULT true,
    "ChkReg1Src" BOOLEAN NOT NULL DEFAULT false,
    "ChkReg1Des" BOOLEAN NOT NULL DEFAULT false,
    "ChkReg1Via" BOOLEAN NOT NULL DEFAULT false,
    "ChkReg2Route" BOOLEAN NOT NULL DEFAULT false,
    "ChkReg2Src" BOOLEAN NOT NULL DEFAULT false,
    "ChkReg2Des" BOOLEAN NOT NULL DEFAULT false,
    "ChkReg2Via" BOOLEAN NOT NULL DEFAULT false,
    "BoardType" INTEGER NOT NULL DEFAULT 0,
    "DataSave" BOOLEAN NOT NULL DEFAULT false,
    "chkEnglish" BOOLEAN NOT NULL DEFAULT true,
    "chkReg1" BOOLEAN NOT NULL DEFAULT true,
    "chkReg2" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_frontdisplayboarddetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_reardisplayboarddetails" (
    "id" SERIAL NOT NULL,
    "ChkRoute" BOOLEAN,
    "ChkSrc" BOOLEAN NOT NULL DEFAULT true,
    "ChkDes" BOOLEAN NOT NULL DEFAULT true,
    "ChkVia" BOOLEAN NOT NULL DEFAULT true,
    "ChkSrcScroll" BOOLEAN NOT NULL DEFAULT false,
    "ChkDesScroll" BOOLEAN NOT NULL DEFAULT true,
    "ChkViaScroll" BOOLEAN NOT NULL DEFAULT true,
    "RoutePos" INTEGER NOT NULL DEFAULT 0,
    "RouteFont" INTEGER NOT NULL DEFAULT 1,
    "RouteSpeed" INTEGER NOT NULL DEFAULT 1,
    "SrcPos" INTEGER NOT NULL DEFAULT 1,
    "SrcFont" INTEGER NOT NULL DEFAULT 1,
    "SrcSpeed" INTEGER NOT NULL DEFAULT 1,
    "DesPos" INTEGER NOT NULL DEFAULT 0,
    "DesFont" INTEGER NOT NULL DEFAULT 0,
    "DesSpeed" INTEGER NOT NULL DEFAULT 0,
    "ViaPos" INTEGER NOT NULL DEFAULT 0,
    "ViaFont" INTEGER NOT NULL DEFAULT 0,
    "ViaSpeed" INTEGER NOT NULL DEFAULT 0,
    "RouteNo" TEXT,
    "DefaultSettings" BOOLEAN NOT NULL DEFAULT false,
    "GroupId" TEXT,
    "BoardType" INTEGER NOT NULL DEFAULT 0,
    "DataSave" BOOLEAN NOT NULL DEFAULT false,
    "chkEnglish" BOOLEAN NOT NULL DEFAULT true,
    "chkReg1" BOOLEAN NOT NULL DEFAULT true,
    "chkReg2" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_reardisplayboarddetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_sidedisplayboarddetails" (
    "id" SERIAL NOT NULL,
    "ChkRoute" BOOLEAN,
    "ChkSrc" BOOLEAN NOT NULL DEFAULT true,
    "ChkDes" BOOLEAN NOT NULL DEFAULT true,
    "ChkVia" BOOLEAN NOT NULL DEFAULT true,
    "ChkSrcScroll" BOOLEAN NOT NULL DEFAULT false,
    "ChkDesScroll" BOOLEAN NOT NULL DEFAULT true,
    "ChkViaScroll" BOOLEAN NOT NULL DEFAULT true,
    "RoutePos" INTEGER NOT NULL DEFAULT 0,
    "RouteFont" INTEGER NOT NULL DEFAULT 1,
    "RouteSpeed" INTEGER NOT NULL DEFAULT 1,
    "SrcPos" INTEGER NOT NULL DEFAULT 1,
    "SrcFont" INTEGER NOT NULL DEFAULT 1,
    "SrcSpeed" INTEGER NOT NULL DEFAULT 1,
    "DesPos" INTEGER NOT NULL DEFAULT 0,
    "DesFont" INTEGER NOT NULL DEFAULT 0,
    "DesSpeed" INTEGER NOT NULL DEFAULT 0,
    "ViaPos" INTEGER NOT NULL DEFAULT 0,
    "ViaFont" INTEGER NOT NULL DEFAULT 0,
    "ViaSpeed" INTEGER NOT NULL DEFAULT 0,
    "RouteNo" TEXT,
    "DefaultSettings" BOOLEAN NOT NULL DEFAULT false,
    "GroupId" TEXT,
    "BoardType" INTEGER NOT NULL DEFAULT 0,
    "DataSave" BOOLEAN NOT NULL DEFAULT false,
    "chkEnglish" BOOLEAN NOT NULL DEFAULT true,
    "chkReg1" BOOLEAN NOT NULL DEFAULT true,
    "chkReg2" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_sidedisplayboarddetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_internaldisplayboarddetails" (
    "id" SERIAL NOT NULL,
    "ChkRoute" BOOLEAN,
    "ChkSrc" BOOLEAN NOT NULL DEFAULT true,
    "ChkDes" BOOLEAN NOT NULL DEFAULT true,
    "ChkVia" BOOLEAN NOT NULL DEFAULT true,
    "RoutePos" INTEGER NOT NULL DEFAULT 0,
    "RouteFont" INTEGER NOT NULL DEFAULT 1,
    "RouteSpeed" INTEGER NOT NULL DEFAULT 1,
    "SrcPos" INTEGER NOT NULL DEFAULT 1,
    "SrcFont" INTEGER NOT NULL DEFAULT 1,
    "SrcSpeed" INTEGER NOT NULL DEFAULT 1,
    "DesPos" INTEGER NOT NULL DEFAULT 0,
    "DesFont" INTEGER NOT NULL DEFAULT 0,
    "DesSpeed" INTEGER NOT NULL DEFAULT 0,
    "ViaPos" INTEGER NOT NULL DEFAULT 0,
    "ViaFont" INTEGER NOT NULL DEFAULT 0,
    "ViaSpeed" INTEGER NOT NULL DEFAULT 0,
    "RouteNo" TEXT,
    "DefaultSettings" BOOLEAN NOT NULL DEFAULT false,
    "GroupId" TEXT,
    "BoardType" INTEGER NOT NULL DEFAULT 0,
    "DataSave" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_internaldisplayboarddetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_groupdetails" (
    "id" SERIAL NOT NULL,
    "GroupName" TEXT,
    "RouteNames" TEXT,
    "VersionNo" TEXT,
    "SideSloganIds" TEXT,
    "RearSloganIds" TEXT,
    "FrontSloganIds" TEXT,
    "InternalSloganIds" TEXT,
    CONSTRAINT "tbl_groupdetails_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_slogandetails" (
    "SloganId" SERIAL NOT NULL,
    "EnglishSlogan" TEXT,
    "Reg1Slogan" TEXT,
    "Reg2Slogan" TEXT,
    "Reg1Language" TEXT,
    "Reg2Language" TEXT,
    "DataSave" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_slogandetails_pkey" PRIMARY KEY ("SloganId")
);

-- CreateTable
CREATE TABLE "tbl_specialmessages" (
    "MessageId" SERIAL NOT NULL,
    "EnglishMessage" TEXT,
    "Reg1Message" TEXT,
    "Reg2Message" TEXT,
    "Reg1Language" TEXT,
    "Reg2Language" TEXT,
    "DataSave" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "tbl_specialmessages_pkey" PRIMARY KEY ("MessageId")
);

-- CreateTable
CREATE TABLE "tbl_gpsdatainfo" (
    "id" SERIAL NOT NULL,
    "RouteName" TEXT,
    "StopName" TEXT,
    "NextStopDistance" BIGINT,
    "CurrentStopDistance" BIGINT,
    "ArrivingStopDistance" BIGINT,
    "StopIdNames" TEXT,
    "StoptoStopDistance" BIGINT DEFAULT 0,
    CONSTRAINT "tbl_gpsdatainfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_trafficpoints" (
    "TrafficPointId" SERIAL NOT NULL,
    "RouteName" TEXT,
    "Latitude" TEXT,
    "Longitude" TEXT,
    "SignalType" TEXT,
    CONSTRAINT "tbl_trafficpoints_pkey" PRIMARY KEY ("TrafficPointId")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
