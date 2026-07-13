/**
 * Compare Export Data Diagnostic Script
 *
 * Compares the data used for packet generation between:
 * 1. React BRIS (PostgreSQL database via Prisma)
 * 2. .NET BrisPacketEngine (what it receives from React BRIS)
 *
 * Usage:
 *   node scripts/compareExportData.js <groupId> [routeName]
 *
 * Example:
 *   node scripts/compareExportData.js "TNSC" "Route1"
 */

import { PrismaClient } from '@prisma/client';
import { getSrcDesViaType } from '../src/utils/srcDesVia.js';
import axios from 'axios';

const prisma = new PrismaClient();
const PACKET_ENGINE_URL = process.env.PACKET_ENGINE_URL || 'http://localhost:5155';

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.log('Usage: node scripts/compareExportData.js <groupId> [routeName]');
    console.log('Example: node scripts/compareExportData.js "TNSC" "Route1"');
    process.exit(1);
  }

  const groupId = args[0];
  const routeNameFilter = args[1] || null;

  console.log('========================================');
  console.log('EXPORT DATA COMPARISON DIAGNOSTIC');
  console.log('========================================');
  console.log('Group:', groupId);
  console.log('Route filter:', routeNameFilter || '(all routes)');
  console.log('');

  const group = await prisma.groupDetail.findUnique({ where: { GroupName: groupId } });
  if (!group) {
    console.error('Group not found:', groupId);
    process.exit(1);
  }

  const routeNames = group.RouteNames ? group.RouteNames.split(',').map(r => r.trim()).filter(Boolean) : [];
  const routes = await prisma.routeDetail.findMany({ where: { RouteName: { in: routeNames } } });

  if (routeNameFilter) {
    const route = routes.find(r => r.RouteName === routeNameFilter);
    if (!route) { console.error('Route not found:', routeNameFilter); process.exit(1); }
    printRouteData('React BRIS (Database)', [route]);
  } else {
    printRouteData('React BRIS (Database)', routes);
  }

  const frontSettings = await prisma.frontDisplayBoard.findFirst({ where: { GroupId: group.GroupName } });
  console.log('\n--- BOARD SETTINGS (React BRIS) ---');
  if (frontSettings) {
    console.log('Front chkEnglish:', frontSettings.chkEnglish);
    console.log('Front chkReg1:', frontSettings.chkReg1);
    console.log('Front chkReg2:', frontSettings.chkReg2);
    console.log('Front RouteFont:', frontSettings.RouteFont, 'RoutePos:', frontSettings.RoutePos, 'RouteSpeed:', frontSettings.RouteSpeed);
    console.log('Front SrcFont:', frontSettings.SrcFont, 'SrcPos:', frontSettings.SrcPos, 'SrcSpeed:', frontSettings.SrcSpeed);
    console.log('Front DesFont:', frontSettings.DesFont, 'DesPos:', frontSettings.DesPos, 'DesSpeed:', frontSettings.DesSpeed);
    console.log('Front ViaFont:', frontSettings.ViaFont, 'ViaPos:', frontSettings.ViaPos, 'ViaSpeed:', frontSettings.ViaSpeed);
    console.log('Front DataSave:', frontSettings.DataSave);
  }

  // --- Send to .NET engine for comparison ---
  console.log('\n--- SENDING TO .NET ENGINE ---');
  try {
    const stationMap = (await prisma.stopDetail.findMany({})).map(s => ({
      StationName: s.StopName, Reg1StationName: s.Reg1StopName || '', Reg2StationName: s.Reg2StopName || '',
    }));
    const sideSettings = await prisma.sideDisplayBoard.findFirst({ where: { GroupId: group.GroupName } });
    const rearSettings = await prisma.rearDisplayBoard.findFirst({ where: { GroupId: group.GroupName } });
    const internalSettings = await prisma.internalDisplayBoard.findFirst({ where: { GroupId: group.GroupName } });
    const bulkReq = buildBulkExportRequest(routes, stationMap, group, frontSettings, sideSettings, rearSettings, internalSettings);

    const response = await axios.post(`${PACKET_ENGINE_URL}/api/packet/export?diagnostics=true`, bulkReq, { timeout: 10000 });
    if (response.data.ReceivedData) {
      console.log('\n--- .NET ENGINE RECEIVED DATA ---');
      printRouteData('.NET Engine', response.data.ReceivedData.Routes || []);
    }
  } catch (err) {
    console.log('Could not connect to .NET engine at', PACKET_ENGINE_URL, '-', err.message);
    console.log('Ensure BrisPacketEngine is running on port 5155');
  }

  console.log('\n========================================');
  console.log('Compare "React BRIS (Database)" vs ".NET Engine RECEIVED DATA"');
  console.log('Fields to check: RouteName, RouteNo, SrcName, DesName, ViaName');
  console.log('  Reg1SrcName, Reg1DesName, Reg1ViaName, DataSave');
  console.log('========================================');
  await prisma.$disconnect();
}

function printRouteData(source, routes) {
  console.log(`\n--- ${source} ---`);
  routes.forEach((r, i) => {
    console.log(`Route[${i}]: RouteName="${r.RouteName}" RouteNo="${r.RouteNo}"`);
    console.log(`  SrcName="${r.SrcName}" DesName="${r.DesName}" ViaName="${r.ViaName}"`);
    console.log(`  Reg1Src="${r.Reg1SrcName}" Reg1Des="${r.Reg1DesName}" Reg1Via="${r.Reg1ViaName}"`);
    console.log(`  Reg2Src="${r.Reg2SrcName}" Reg2Des="${r.Reg2DesName}" Reg2Via="${r.Reg2ViaName}"`);
    console.log(`  DataSave=${r.DataSave} SrcDesViaType=${r.SrcDesViaType ?? 'null'}`);
  });
}

function buildBulkExportRequest(routes, stationMap, group, frontSettings, sideSettings, rearSettings, internalSettings) {
  return {
    Routes: routes.map(route => {
      const srcDesViaTypeStr = getSrcDesViaType(route);
      const map = { 'src': 0, 'src-dest': 1, 'src-dest-via': 2 };
      return {
        RouteName: route.RouteName, RouteNo: route.RouteNo || route.RouteName,
        SrcName: route.SrcName || '', DesName: route.DesName || '', ViaName: route.ViaName || '',
        Reg1SrcName: route.Reg1SrcName || '', Reg1DesName: route.Reg1DesName || '', Reg1ViaName: route.Reg1ViaName || '',
        Reg2SrcName: route.Reg2SrcName || '', Reg2DesName: route.Reg2DesName || '', Reg2ViaName: route.Reg2ViaName || '',
        DataSave: route.DataSave || false, SrcDesViaType: map[srcDesViaTypeStr] ?? 0,
      };
    }),
    Stops: stationMap.map(s => ({
      StopName: s.StationName, Reg1StopName: s.Reg1StationName || '',
      Reg2StopName: s.Reg2StationName || '', FileName: '',
    })),
    BoardSettings: {
      Front: frontSettings ? {
        DataSave: frontSettings.DataSave || false,
        ChkEnglish: frontSettings.chkEnglish !== false,
        ChkReg1: frontSettings.chkReg1 === true,
        ChkReg2: frontSettings.chkReg2 === true,
        RouteFont: frontSettings.RouteFont ?? 1, RoutePos: frontSettings.RoutePos ?? 8, RouteSpeed: frontSettings.RouteSpeed ?? 8,
        SrcFont: frontSettings.SrcFont ?? 1, SrcPos: frontSettings.SrcPos ?? 0, SrcSpeed: frontSettings.SrcSpeed ?? 8,
        DesFont: frontSettings.DesFont ?? 1, DesPos: frontSettings.DesPos ?? 0, DesSpeed: frontSettings.DesSpeed ?? 8,
        ViaFont: frontSettings.ViaFont ?? 1, ViaPos: frontSettings.ViaPos ?? 9, ViaSpeed: frontSettings.ViaSpeed ?? 8,
      } : null,
      Side: sideSettings ? {
        ChkEnglish: sideSettings.chkEnglish !== false, ChkReg1: sideSettings.chkReg1 === true, ChkReg2: sideSettings.chkReg2 === true,
        RouteFont: sideSettings.RouteFont ?? 1, RoutePos: sideSettings.RoutePos ?? 8, RouteSpeed: sideSettings.RouteSpeed ?? 8,
        SrcFont: sideSettings.SrcFont ?? 1, SrcPos: sideSettings.SrcPos ?? 0, SrcSpeed: sideSettings.SrcSpeed ?? 8,
        DesFont: sideSettings.DesFont ?? 1, DesPos: sideSettings.DesPos ?? 0, DesSpeed: sideSettings.DesSpeed ?? 8,
        ViaFont: sideSettings.ViaFont ?? 1, ViaPos: sideSettings.ViaPos ?? 9, ViaSpeed: sideSettings.ViaSpeed ?? 8,
      } : null,
      Rear: rearSettings ? {
        ChkEnglish: rearSettings.chkEnglish !== false, ChkReg1: rearSettings.chkReg1 === true, ChkReg2: rearSettings.chkReg2 === true,
        RouteFont: rearSettings.RouteFont ?? 1, RoutePos: rearSettings.RoutePos ?? 8, RouteSpeed: rearSettings.RouteSpeed ?? 8,
        SrcFont: rearSettings.SrcFont ?? 1, SrcPos: rearSettings.SrcPos ?? 0, SrcSpeed: rearSettings.SrcSpeed ?? 8,
        DesFont: rearSettings.DesFont ?? 1, DesPos: rearSettings.DesPos ?? 0, DesSpeed: rearSettings.DesSpeed ?? 8,
        ViaFont: rearSettings.ViaFont ?? 1, ViaPos: rearSettings.ViaPos ?? 9, ViaSpeed: rearSettings.ViaSpeed ?? 8,
      } : null,
      Internal: internalSettings ? {
        Line1Font: internalSettings.Line1Font ?? 2, Line1Pos: internalSettings.Line1Pos ?? 0, Line1Speed: internalSettings.Line1Speed ?? 8,
        ChkLang2: internalSettings.ChkLang2 || false, ChkLang3: internalSettings.ChkLang3 || false,
      } : null,
    },
  };
}

main().catch(err => { console.error('Diagnostic failed:', err); process.exit(1); });