-- PostgreSQL Schema for BRIS (Bus Route Information System)
-- Converted from MySQL to PostgreSQL
-- Generated: 2026-05-26

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: tbl_busstoplatlong
CREATE TABLE IF NOT EXISTS tbl_busstoplatlong (
  "StopName" VARCHAR(50) NOT NULL,
  "StopId" VARCHAR(50) NOT NULL,
  "Latitude" VARCHAR(30) NOT NULL,
  "LatitudeDir" VARCHAR(10),
  "Longitude" VARCHAR(30) NOT NULL,
  "LogitudeDir" VARCHAR(10),
  PRIMARY KEY ("StopId")
);

-- Table: tbl_defcurnxtarrstops
CREATE TABLE IF NOT EXISTS tbl_defcurnxtarrstops (
  "id" SERIAL PRIMARY KEY,
  "EngCurStop" VARCHAR(200),
  "Reg1CurStop" VARCHAR(200),
  "Reg2CurStop" VARCHAR(200),
  "EngNxtStop" VARCHAR(200),
  "Reg1NxtStop" VARCHAR(200),
  "Reg2NxtStop" VARCHAR(200),
  "EngArrStop" VARCHAR(200),
  "Reg1ArrStop" VARCHAR(200),
  "Reg2ArrStop" VARCHAR(200)
);

-- Table: tbl_frontdisplayboarddetails
CREATE TABLE IF NOT EXISTS tbl_frontdisplayboarddetails (
  "id" SERIAL PRIMARY KEY,
  "ChkRoute" BOOLEAN,
  "ChkSrc" BOOLEAN DEFAULT TRUE,
  "ChkDes" BOOLEAN DEFAULT TRUE,
  "ChkVia" BOOLEAN DEFAULT TRUE,
  "ChkSrcScroll" BOOLEAN DEFAULT TRUE,
  "ChkDesScroll" BOOLEAN DEFAULT TRUE,
  "ChkViaScroll" BOOLEAN DEFAULT TRUE,
  "RoutePos" SMALLINT DEFAULT 0,
  "RouteFont" SMALLINT DEFAULT 1,
  "RouteSpeed" SMALLINT DEFAULT 1,
  "SrcPos" SMALLINT DEFAULT 1,
  "SrcFont" SMALLINT DEFAULT 1,
  "SrcSpeed" SMALLINT DEFAULT 1,
  "DesPos" SMALLINT DEFAULT 0,
  "DesFont" SMALLINT DEFAULT 0,
  "DesSpeed" SMALLINT DEFAULT 0,
  "ViaPos" SMALLINT DEFAULT 0,
  "ViaFont" SMALLINT DEFAULT 0,
  "ViaSpeed" SMALLINT DEFAULT 0,
  "RouteNo" VARCHAR(100),
  "DefaultSettings" BOOLEAN DEFAULT FALSE,
  "GroupId" VARCHAR(100),
  "ChkReg1Route" BOOLEAN DEFAULT TRUE,
  "ChkReg1Src" BOOLEAN DEFAULT TRUE,
  "ChkReg1Des" BOOLEAN DEFAULT FALSE,
  "ChkReg1Via" BOOLEAN DEFAULT FALSE,
  "ChkReg1SrcScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg1DesScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg1ViaScroll" BOOLEAN DEFAULT FALSE,
  "Reg1RoutePos" SMALLINT DEFAULT 0,
  "Reg1RouteFont" SMALLINT DEFAULT 0,
  "Reg1RouteSpeed" SMALLINT DEFAULT 0,
  "Reg1SrcPos" SMALLINT DEFAULT 0,
  "Reg1SrcFont" SMALLINT DEFAULT 0,
  "Reg1SrcSpeed" SMALLINT DEFAULT 0,
  "Reg1DesPos" SMALLINT DEFAULT 0,
  "Reg1DesFont" SMALLINT DEFAULT 0,
  "Reg1DesSpeed" SMALLINT DEFAULT 0,
  "Reg1ViaPos" SMALLINT DEFAULT 0,
  "Reg1ViaFont" SMALLINT DEFAULT 0,
  "Reg1ViaSpeed" SMALLINT DEFAULT 0,
  "ChkReg2Route" BOOLEAN DEFAULT FALSE,
  "ChkReg2Src" BOOLEAN DEFAULT FALSE,
  "ChkReg2Des" BOOLEAN DEFAULT FALSE,
  "ChkReg2Via" BOOLEAN DEFAULT FALSE,
  "ChkReg2SrcScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg2DesScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg2ViaScroll" BOOLEAN DEFAULT FALSE,
  "Reg2RoutePos" SMALLINT DEFAULT 0,
  "Reg2RouteFont" SMALLINT DEFAULT 0,
  "Reg2RouteSpeed" SMALLINT DEFAULT 0,
  "Reg2SrcPos" SMALLINT DEFAULT 0,
  "Reg2SrcFont" SMALLINT DEFAULT 0,
  "Reg2SrcSpeed" SMALLINT DEFAULT 0,
  "Reg2DesPos" SMALLINT DEFAULT 0,
  "Reg2DesFont" SMALLINT DEFAULT 0,
  "Reg2DesSpeed" SMALLINT DEFAULT 0,
  "Reg2ViaPos" SMALLINT DEFAULT 0,
  "Reg2ViaFont" SMALLINT DEFAULT 0,
  "Reg2ViaSpeed" SMALLINT DEFAULT 0,
  "BoardType" SMALLINT DEFAULT 0,
  "DataSave" BOOLEAN DEFAULT FALSE,
  "chkEnglish" BOOLEAN DEFAULT TRUE,
  "chkReg1" BOOLEAN DEFAULT TRUE,
  "chkReg2" BOOLEAN DEFAULT FALSE
);

-- Table: tbl_gpsdatainfo
CREATE TABLE IF NOT EXISTS tbl_gpsdatainfo (
  "id" SERIAL PRIMARY KEY,
  "RouteName" VARCHAR(200),
  "StopName" VARCHAR(200),
  "NextStopDistance" BIGINT,
  "CurrentStopDistance" BIGINT,
  "ArrivingStopDistance" BIGINT,
  "StopIdNames" VARCHAR(500),
  "StoptoStopDistance" BIGINT DEFAULT 0
);

-- Table: tbl_groupdetails
CREATE TABLE IF NOT EXISTS tbl_groupdetails (
  "id" SERIAL PRIMARY KEY,
  "GroupName" VARCHAR(100),
  "RouteNames" VARCHAR(600),
  "VersionNo" VARCHAR(50),
  "SideSloganIds" VARCHAR(500),
  "RearSloganIds" VARCHAR(500),
  "FrontSloganIds" VARCHAR(500),
  "InternalSloganIds" VARCHAR(500),
  "PreInternalSloganIds" VARCHAR(500)
);

-- Table: tbl_internaldisplayboarddetails
CREATE TABLE IF NOT EXISTS tbl_internaldisplayboarddetails (
  "id" SERIAL PRIMARY KEY,
  "ChkLang1" BOOLEAN DEFAULT TRUE,
  "ChkLang2" BOOLEAN DEFAULT TRUE,
  "ChkLang3" BOOLEAN,
  "ChkLine1" BOOLEAN DEFAULT TRUE,
  "ChkLine2" BOOLEAN DEFAULT TRUE,
  "Line1Pos" SMALLINT DEFAULT 0,
  "Line1Font" SMALLINT DEFAULT 0,
  "Line1Speed" SMALLINT DEFAULT 0,
  "Line2Pos" SMALLINT DEFAULT 0,
  "Line2Font" SMALLINT DEFAULT 0,
  "Line2Speed" SMALLINT DEFAULT 0,
  "Reg1Pos" SMALLINT DEFAULT 0,
  "Reg1Font" SMALLINT DEFAULT 0,
  "Reg1Speed" SMALLINT DEFAULT 0,
  "Reg2Pos" SMALLINT DEFAULT 0,
  "Reg2Font" SMALLINT DEFAULT 0,
  "Reg2Speed" SMALLINT DEFAULT 0,
  "DefaultSettings" BOOLEAN DEFAULT FALSE,
  "GroupId" VARCHAR(100),
  "StopName" VARCHAR(100)
);

-- Table: tbl_languagedetails
CREATE TABLE IF NOT EXISTS tbl_languagedetails (
  "id" SERIAL PRIMARY KEY,
  "chkLang1" SMALLINT,
  "lang1Name" VARCHAR(20),
  "chkLang2" SMALLINT,
  "lang2Name" VARCHAR(20),
  "lang1FullBoldFont" VARCHAR(20),
  "lang1FullBoldSize" SMALLINT,
  "lang1FullBoldHeight" SMALLINT,
  "lang1FullRegFont" VARCHAR(20),
  "lang1FullRegSize" SMALLINT,
  "lang1FullRegHeight" SMALLINT,
  "lang1HalfBoldFont" VARCHAR(20),
  "lang1HalfBoldSize" SMALLINT,
  "lang1HalfBoldHeight" SMALLINT,
  "lang1HalfRegFont" VARCHAR(20),
  "lang1HalfRegSize" SMALLINT,
  "lang1HalfRegHeight" SMALLINT,
  "lang2FullBoldFont" VARCHAR(20),
  "lang2FullBoldSize" SMALLINT,
  "lang2FullBoldHeight" SMALLINT,
  "lang2FullRegFont" VARCHAR(20),
  "lang2FullRegSize" SMALLINT,
  "lang2FullRegHeight" SMALLINT,
  "lang2HalfBoldFont" VARCHAR(20),
  "lang2HalfBoldSize" SMALLINT,
  "lang2HalfBoldHeight" SMALLINT,
  "lang2HalfRegFont" VARCHAR(20),
  "lang2HalfRegSize" SMALLINT,
  "lang2HalfRegHeight" SMALLINT
);

-- Table: tbl_routedetails
CREATE TABLE IF NOT EXISTS tbl_routedetails (
  "RouteName" VARCHAR(100) NOT NULL,
  "Reg1RouteName" VARCHAR(100),
  "Reg2RouteName" VARCHAR(100),
  "SrcName" VARCHAR(200),
  "DesName" VARCHAR(200),
  "ViaName" VARCHAR(1200),
  "Reg1SrcName" VARCHAR(200),
  "Reg1DesName" VARCHAR(200),
  "Reg1ViaName" VARCHAR(1200),
  "Reg2SrcName" VARCHAR(200),
  "Reg2DesName" VARCHAR(200),
  "Reg2ViaName" VARCHAR(1200),
  "ChkReg1Lang" BOOLEAN DEFAULT TRUE,
  "ChkReg2Lang" BOOLEAN DEFAULT TRUE,
  "Lang1Name" VARCHAR(20),
  "Lang2Name" VARCHAR(20),
  "SrcDesCasing" VARCHAR(10) DEFAULT 'Normal',
  "ViaCasing" VARCHAR(10) DEFAULT 'Normal',
  "ChkEnglish" BOOLEAN DEFAULT TRUE,
  "FileName" VARCHAR(200),
  "InternalSloganDetails" VARCHAR(600),
  "InternalPreSloganDetails" VARCHAR(600),
  "Extra" VARCHAR(100),
  "chkRegRouteLang1" BOOLEAN DEFAULT FALSE,
  "chkRegRouteLang2" BOOLEAN DEFAULT FALSE,
  "chkEnglishLang" BOOLEAN DEFAULT TRUE,
  "DataSave" BOOLEAN DEFAULT FALSE,
  "RouteNo" VARCHAR(100),
  PRIMARY KEY ("RouteName")
);

-- Table: tbl_reardisplayboarddetails
CREATE TABLE IF NOT EXISTS tbl_reardisplayboarddetails (
  "id" SERIAL PRIMARY KEY,
  "ChkRoute" BOOLEAN,
  "ChkSrc" BOOLEAN DEFAULT TRUE,
  "ChkDes" BOOLEAN DEFAULT TRUE,
  "ChkVia" BOOLEAN DEFAULT TRUE,
  "ChkSrcScroll" BOOLEAN DEFAULT TRUE,
  "ChkDesScroll" BOOLEAN DEFAULT TRUE,
  "ChkViaScroll" BOOLEAN DEFAULT TRUE,
  "RoutePos" SMALLINT DEFAULT 0,
  "RouteFont" SMALLINT DEFAULT 1,
  "RouteSpeed" SMALLINT DEFAULT 1,
  "SrcPos" SMALLINT DEFAULT 1,
  "SrcFont" SMALLINT DEFAULT 1,
  "SrcSpeed" SMALLINT DEFAULT 1,
  "DesPos" SMALLINT DEFAULT 0,
  "DesFont" SMALLINT DEFAULT 0,
  "DesSpeed" SMALLINT DEFAULT 0,
  "ViaPos" SMALLINT DEFAULT 0,
  "ViaFont" SMALLINT DEFAULT 0,
  "ViaSpeed" SMALLINT DEFAULT 0,
  "RouteNo" VARCHAR(100),
  "DefaultSettings" BOOLEAN DEFAULT FALSE,
  "GroupId" VARCHAR(100),
  "ChkReg1Route" BOOLEAN DEFAULT TRUE,
  "ChkReg1Src" BOOLEAN DEFAULT TRUE,
  "ChkReg1Des" BOOLEAN DEFAULT FALSE,
  "ChkReg1Via" BOOLEAN DEFAULT FALSE,
  "ChkReg1SrcScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg1DesScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg1ViaScroll" BOOLEAN DEFAULT FALSE,
  "Reg1RoutePos" SMALLINT DEFAULT 0,
  "Reg1RouteFont" SMALLINT DEFAULT 0,
  "Reg1RouteSpeed" SMALLINT DEFAULT 0,
  "Reg1SrcPos" SMALLINT DEFAULT 0,
  "Reg1SrcFont" SMALLINT DEFAULT 0,
  "Reg1SrcSpeed" SMALLINT DEFAULT 0,
  "Reg1DesPos" SMALLINT DEFAULT 0,
  "Reg1DesFont" SMALLINT DEFAULT 0,
  "Reg1DesSpeed" SMALLINT DEFAULT 0,
  "Reg1ViaPos" SMALLINT DEFAULT 0,
  "Reg1ViaFont" SMALLINT DEFAULT 0,
  "Reg1ViaSpeed" SMALLINT DEFAULT 0,
  "ChkReg2Route" BOOLEAN DEFAULT FALSE,
  "ChkReg2Src" BOOLEAN DEFAULT FALSE,
  "ChkReg2Des" BOOLEAN DEFAULT FALSE,
  "ChkReg2Via" BOOLEAN DEFAULT FALSE,
  "ChkReg2SrcScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg2DesScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg2ViaScroll" BOOLEAN DEFAULT FALSE,
  "Reg2RoutePos" SMALLINT DEFAULT 0,
  "Reg2RouteFont" SMALLINT DEFAULT 0,
  "Reg2RouteSpeed" SMALLINT DEFAULT 0,
  "Reg2SrcPos" SMALLINT DEFAULT 0,
  "Reg2SrcFont" SMALLINT DEFAULT 0,
  "Reg2SrcSpeed" SMALLINT DEFAULT 0,
  "Reg2DesPos" SMALLINT DEFAULT 0,
  "Reg2DesFont" SMALLINT DEFAULT 0,
  "Reg2DesSpeed" SMALLINT DEFAULT 0,
  "Reg2ViaPos" SMALLINT DEFAULT 0,
  "Reg2ViaFont" SMALLINT DEFAULT 0,
  "Reg2ViaSpeed" SMALLINT DEFAULT 0,
  "BoardType" SMALLINT DEFAULT 0,
  "DataSave" BOOLEAN DEFAULT FALSE,
  "chkEnglish" BOOLEAN DEFAULT TRUE,
  "chkReg1" BOOLEAN DEFAULT TRUE,
  "chkReg2" BOOLEAN DEFAULT FALSE
);

-- Table: tbl_sidedisplayboarddetails
CREATE TABLE IF NOT EXISTS tbl_sidedisplayboarddetails (
  "id" SERIAL PRIMARY KEY,
  "ChkRoute" BOOLEAN,
  "ChkSrc" BOOLEAN DEFAULT TRUE,
  "ChkDes" BOOLEAN DEFAULT TRUE,
  "ChkVia" BOOLEAN DEFAULT TRUE,
  "ChkSrcScroll" BOOLEAN DEFAULT TRUE,
  "ChkDesScroll" BOOLEAN DEFAULT TRUE,
  "ChkViaScroll" BOOLEAN DEFAULT TRUE,
  "RoutePos" SMALLINT DEFAULT 0,
  "RouteFont" SMALLINT DEFAULT 1,
  "RouteSpeed" SMALLINT DEFAULT 1,
  "SrcPos" SMALLINT DEFAULT 1,
  "SrcFont" SMALLINT DEFAULT 1,
  "SrcSpeed" SMALLINT DEFAULT 1,
  "DesPos" SMALLINT DEFAULT 0,
  "DesFont" SMALLINT DEFAULT 0,
  "DesSpeed" SMALLINT DEFAULT 0,
  "ViaPos" SMALLINT DEFAULT 0,
  "ViaFont" SMALLINT DEFAULT 0,
  "ViaSpeed" SMALLINT DEFAULT 0,
  "RouteNo" VARCHAR(100),
  "DefaultSettings" BOOLEAN DEFAULT FALSE,
  "GroupId" VARCHAR(100),
  "ChkReg1Route" BOOLEAN DEFAULT TRUE,
  "ChkReg1Src" BOOLEAN DEFAULT TRUE,
  "ChkReg1Des" BOOLEAN DEFAULT FALSE,
  "ChkReg1Via" BOOLEAN DEFAULT FALSE,
  "ChkReg1SrcScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg1DesScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg1ViaScroll" BOOLEAN DEFAULT FALSE,
  "Reg1RoutePos" SMALLINT DEFAULT 0,
  "Reg1RouteFont" SMALLINT DEFAULT 0,
  "Reg1RouteSpeed" SMALLINT DEFAULT 0,
  "Reg1SrcPos" SMALLINT DEFAULT 0,
  "Reg1SrcFont" SMALLINT DEFAULT 0,
  "Reg1SrcSpeed" SMALLINT DEFAULT 0,
  "Reg1DesPos" SMALLINT DEFAULT 0,
  "Reg1DesFont" SMALLINT DEFAULT 0,
  "Reg1DesSpeed" SMALLINT DEFAULT 0,
  "Reg1ViaPos" SMALLINT DEFAULT 0,
  "Reg1ViaFont" SMALLINT DEFAULT 0,
  "Reg1ViaSpeed" SMALLINT DEFAULT 0,
  "ChkReg2Route" BOOLEAN DEFAULT FALSE,
  "ChkReg2Src" BOOLEAN DEFAULT FALSE,
  "ChkReg2Des" BOOLEAN DEFAULT FALSE,
  "ChkReg2Via" BOOLEAN DEFAULT FALSE,
  "ChkReg2SrcScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg2DesScroll" BOOLEAN DEFAULT FALSE,
  "ChkReg2ViaScroll" BOOLEAN DEFAULT FALSE,
  "Reg2RoutePos" SMALLINT DEFAULT 0,
  "Reg2RouteFont" SMALLINT DEFAULT 0,
  "Reg2RouteSpeed" SMALLINT DEFAULT 0,
  "Reg2SrcPos" SMALLINT DEFAULT 0,
  "Reg2SrcFont" SMALLINT DEFAULT 0,
  "Reg2SrcSpeed" SMALLINT DEFAULT 0,
  "Reg2DesPos" SMALLINT DEFAULT 0,
  "Reg2DesFont" SMALLINT DEFAULT 0,
  "Reg2DesSpeed" SMALLINT DEFAULT 0,
  "Reg2ViaPos" SMALLINT DEFAULT 0,
  "Reg2ViaFont" SMALLINT DEFAULT 0,
  "Reg2ViaSpeed" SMALLINT DEFAULT 0,
  "BoardType" SMALLINT DEFAULT 0,
  "DataSave" BOOLEAN DEFAULT FALSE,
  "chkEnglish" BOOLEAN DEFAULT TRUE,
  "chkReg1" BOOLEAN DEFAULT TRUE,
  "chkReg2" BOOLEAN DEFAULT FALSE
);

-- Table: tbl_slogandetails
CREATE TABLE IF NOT EXISTS tbl_slogandetails (
  "id" SERIAL PRIMARY KEY,
  "SloganId" VARCHAR(50) NOT NULL,
  "EnglishSlogan" VARCHAR(500),
  "Reg1Slogan" VARCHAR(500),
  "Reg2Slogan" VARCHAR(500),
  "Reg1Language" VARCHAR(100),
  "Reg2Language" VARCHAR(100),
  "IsActive" BOOLEAN DEFAULT TRUE,
  "CreatedDate" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "ModifiedDate" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("SloganId")
);

-- Table: tbl_specialmessages
CREATE TABLE IF NOT EXISTS tbl_specialmessages (
  "id" SERIAL PRIMARY KEY,
  "MessageId" VARCHAR(50) NOT NULL,
  "EnglishMessage" VARCHAR(1000),
  "Reg1Message" VARCHAR(1000),
  "Reg2Message" VARCHAR(1000),
  "Reg1Language" VARCHAR(100),
  "Reg2Language" VARCHAR(100),
  "IsActive" BOOLEAN DEFAULT TRUE,
  "CreatedDate" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "ModifiedDate" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("MessageId")
);

-- Table: tbl_stationdetails
CREATE TABLE IF NOT EXISTS tbl_stationdetails (
  "id" SERIAL PRIMARY KEY,
  "StationName" VARCHAR(200) NOT NULL,
  "StationId" VARCHAR(50) NOT NULL,
  "Reg1StationName" VARCHAR(200),
  "Reg2StationName" VARCHAR(200),
  "Latitude" VARCHAR(30),
  "Longitude" VARCHAR(30),
  "IsActive" BOOLEAN DEFAULT TRUE,
  UNIQUE ("StationId")
);

-- Table: tbl_trafficpoints
CREATE TABLE IF NOT EXISTS tbl_trafficpoints (
  "id" SERIAL PRIMARY KEY,
  "PointName" VARCHAR(200),
  "Latitude" VARCHAR(30),
  "Longitude" VARCHAR(30),
  "PointType" VARCHAR(50),
  "IsActive" BOOLEAN DEFAULT TRUE
);

-- Table: users (NEW - for authentication)
CREATE TABLE IF NOT EXISTS users (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "username" VARCHAR(50) NOT NULL UNIQUE,
  "email" VARCHAR(100) NOT NULL UNIQUE,
  "password" VARCHAR(255) NOT NULL,
  "role" VARCHAR(20) DEFAULT 'user',
  "isActive" BOOLEAN DEFAULT TRUE,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: tbl_sloganinternaldetails
CREATE TABLE IF NOT EXISTS tbl_sloganinternaldetails (
  "SloganIDName" VARCHAR(100) NOT NULL,
  "chkEnglish" BOOLEAN DEFAULT TRUE,
  "ChkReg1" BOOLEAN DEFAULT TRUE,
  "ChkReg2" BOOLEAN DEFAULT TRUE,
  "ChkLine1" BOOLEAN DEFAULT TRUE,
  "ChkImageLine1" BOOLEAN DEFAULT FALSE,
  "Line1Data" VARCHAR(500),
  "Line1Imagepath" VARCHAR(100),
  "Line1Pos" SMALLINT DEFAULT 0,
  "Line1Font" SMALLINT DEFAULT 0,
  "Line1Speed" SMALLINT DEFAULT 3,
  "chkLine2" BOOLEAN DEFAULT TRUE,
  "ChkImageLine2" BOOLEAN DEFAULT FALSE,
  "Line2data" VARCHAR(500),
  "Line2ImagePath" VARCHAR(100),
  "Line2Pos" SMALLINT DEFAULT 0,
  "Line2Font" SMALLINT DEFAULT 0,
  "Line2Speed" SMALLINT DEFAULT 3,
  "ChkImageReg1" BOOLEAN DEFAULT FALSE,
  "Reg1data" VARCHAR(500),
  "Reg1ImagePath" VARCHAR(100),
  "Reg1Pos" SMALLINT DEFAULT 0,
  "Reg1Font" SMALLINT DEFAULT 0,
  "Reg1Speed" SMALLINT DEFAULT 3,
  "ChkImageReg2" BOOLEAN DEFAULT FALSE,
  "Reg2Data" VARCHAR(500),
  "Reg2ImagePath" VARCHAR(100),
  "Reg2Pos" SMALLINT DEFAULT 0,
  "Reg2Font" SMALLINT DEFAULT 0,
  "Reg2Speed" SMALLINT DEFAULT 3,
  "EngImageSide" SMALLINT DEFAULT 0,
  "Reg1ImageSide" SMALLINT DEFAULT 0,
  "Reg2ImageSide" SMALLINT,
  "SloganSave" BOOLEAN DEFAULT FALSE,
  "MsgNo" SMALLINT DEFAULT 1,
  "DisplayBoardType" SMALLINT DEFAULT 1,
  "AudioFile" VARCHAR(50),
  "Extra" VARCHAR(50),
  PRIMARY KEY ("SloganIDName")
);

-- Table: tbl_stopdetails
CREATE TABLE IF NOT EXISTS tbl_stopdetails (
  "StopName" VARCHAR(50),
  "Reg1StopName" VARCHAR(50),
  "Reg2StopName" VARCHAR(50),
  "CurrentStopEngLine1" VARCHAR(200),
  "CurrentStopEngLine2" VARCHAR(200),
  "CurrentStopReg1" VARCHAR(200),
  "CurrentStopReg2" VARCHAR(200),
  "NextStopEngLine1" VARCHAR(200),
  "NextStopEngLine2" VARCHAR(200),
  "NextStopReg1" VARCHAR(200),
  "NextStopReg2" VARCHAR(200),
  "AppStopEngLine1" VARCHAR(200),
  "AppStopEngLine2" VARCHAR(200),
  "AppStopReg1" VARCHAR(200),
  "AppStopReg2" VARCHAR(200),
  "CurrentStopAudioFile" VARCHAR(50),
  "NextStopAudioFile" VARCHAR(50),
  "AppStopAudioFile" VARCHAR(200),
  "CurrentStopReg1AudioFile" VARCHAR(50),
  "NextStopReg1AudioFile" VARCHAR(50),
  "AppStopReg1AudioFile" VARCHAR(50),
  "CurrentStopReg2AudioFile" VARCHAR(50),
  "NextStopReg2AudioFile" VARCHAR(50),
  "AppStopReg2AudioFile" VARCHAR(50),
  "NoStopIds" SMALLINT,
  "LatLongId" VARCHAR(500),
  "Latitude" VARCHAR(500),
  "Longitude" VARCHAR(500),
  "chkCurEngLine1" BOOLEAN DEFAULT TRUE,
  "chkCurEngLine2" BOOLEAN DEFAULT TRUE,
  "chkNextEngLine1" BOOLEAN DEFAULT TRUE,
  "chkNextEngLine2" BOOLEAN DEFAULT TRUE,
  "chkArrEngLine1" BOOLEAN DEFAULT TRUE,
  "chkArrEngLine2" BOOLEAN DEFAULT TRUE,
  "StopFileName" VARCHAR(45)
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_gpsdatainfo_route ON tbl_gpsdatainfo("RouteName");
CREATE INDEX IF NOT EXISTS idx_slogandetails_active ON tbl_slogandetails("IsActive");
CREATE INDEX IF NOT EXISTS idx_stationdetails_active ON tbl_stationdetails("IsActive");
CREATE INDEX IF NOT EXISTS idx_users_email ON users("email");
CREATE INDEX IF NOT EXISTS idx_users_username ON users("username");

-- Comments for documentation
COMMENT ON TABLE tbl_busstoplatlong IS 'Bus stop latitude and longitude coordinates';
COMMENT ON TABLE tbl_routedetails IS 'Bus route details with source, destination, and via points';
COMMENT ON TABLE tbl_frontdisplayboarddetails IS 'Front display board configuration settings';
COMMENT ON TABLE tbl_reardisplayboarddetails IS 'Rear display board configuration settings';
COMMENT ON TABLE tbl_sidedisplayboarddetails IS 'Side display board configuration settings';
COMMENT ON TABLE tbl_internaldisplayboarddetails IS 'Internal display board configuration settings';
COMMENT ON TABLE tbl_slogandetails IS 'Multi-language slogans for display';
COMMENT ON TABLE tbl_gpsdatainfo IS 'GPS distance information between stops';
COMMENT ON TABLE users IS 'Application users for authentication';