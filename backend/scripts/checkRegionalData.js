import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('=== Checking Regional Language Data in Database ===\n');

  // 1. Check StationDetail for Reg1/Reg2 names
  const stations = await prisma.stationDetail.findMany({
    where: { IsActive: true },
    select: { StationName: true, Reg1StationName: true, Reg2StationName: true },
  });

  const totalStations = stations.length;
  const hasReg1 = stations.filter(s => s.Reg1StationName && s.Reg1StationName.trim().length > 0);
  const hasReg2 = stations.filter(s => s.Reg2StationName && s.Reg2StationName.trim().length > 0);

  console.log(`StationDetail records (active): ${totalStations}`);
  console.log(`  With Reg1StationName: ${hasReg1.length} / ${totalStations}`);
  console.log(`  With Reg2StationName: ${hasReg2.length} / ${totalStations}`);

  if (hasReg1.length > 0 && hasReg1.length <= 5) {
    console.log('  Sample Reg1 stations:');
    hasReg1.forEach(s => console.log(`    "${s.StationName}" -> "${s.Reg1StationName}"`));
  } else if (hasReg1.length > 5) {
    console.log('  First 5 Reg1 stations:');
    hasReg1.slice(0, 5).forEach(s => console.log(`    "${s.StationName}" -> "${s.Reg1StationName}"`));
  }

  if (hasReg2.length > 0 && hasReg2.length <= 5) {
    console.log('  Sample Reg2 stations:');
    hasReg2.forEach(s => console.log(`    "${s.StationName}" -> "${s.Reg2StationName}"`));
  } else if (hasReg2.length > 5) {
    console.log('  First 5 Reg2 stations:');
    hasReg2.slice(0, 5).forEach(s => console.log(`    "${s.StationName}" -> "${s.Reg2StationName}"`));
  }

  if (hasReg1.length === 0) {
    console.log('  WARNING: No Reg1StationName data found!');
  }
  if (hasReg2.length === 0) {
    console.log('  WARNING: No Reg2StationName data found!');
  }

  // Show some empty ones too
  const emptyReg1 = stations.filter(s => !s.Reg1StationName || s.Reg1StationName.trim().length === 0);
  if (emptyReg1.length > 0 && emptyReg1.length <= totalStations) {
    console.log(`\n  Stations WITHOUT Reg1 (${emptyReg1.length} total), first 3:`);
    emptyReg1.slice(0, 3).forEach(s => console.log(`    "${s.StationName}"`));
  }

  // 2. Check RouteDetail for Reg1/Reg2 route names
  const routes = await prisma.routeDetail.findMany({
    where: { IsActive: true },
    select: { RouteName: true, Reg1RouteName: true, Reg2RouteName: true },
  });

  const totalRoutes = routes.length;
  const hasReg1Route = routes.filter(r => r.Reg1RouteName && r.Reg1RouteName.trim().length > 0);
  const hasReg2Route = routes.filter(r => r.Reg2RouteName && r.Reg2RouteName.trim().length > 0);

  console.log(`\nRouteDetail records (active): ${totalRoutes}`);
  console.log(`  With Reg1RouteName: ${hasReg1Route.length} / ${totalRoutes}`);
  console.log(`  With Reg2RouteName: ${hasReg2Route.length} / ${totalRoutes}`);

  if (hasReg1Route.length > 0 && hasReg1Route.length <= 5) {
    console.log('  Sample Reg1 routes:');
    hasReg1Route.forEach(r => console.log(`    "${r.RouteName}" -> "${r.Reg1RouteName}"`));
  } else if (hasReg1Route.length > 5) {
    console.log('  First 3 Reg1 routes:');
    hasReg1Route.slice(0, 3).forEach(r => console.log(`    "${r.RouteName}" -> "${r.Reg1RouteName}"`));
  }

  if (hasReg2Route.length > 0 && hasReg2Route.length <= 5) {
    console.log('  Sample Reg2 routes:');
    hasReg2Route.forEach(r => console.log(`    "${r.RouteName}" -> "${r.Reg2RouteName}"`));
  } else if (hasReg2Route.length > 5) {
    console.log('  First 3 Reg2 routes:');
    hasReg2Route.slice(0, 3).forEach(r => console.log(`    "${r.RouteName}" -> "${r.Reg2RouteName}"`));
  }

  if (hasReg1Route.length === 0) console.log('  WARNING: No Reg1RouteName data found!');
  if (hasReg2Route.length === 0) console.log('  WARNING: No Reg2RouteName data found!');

  // 3. Check display board settings
  const frontSettings = await prisma.frontDisplayBoard.findMany();
  console.log('\nFrontDisplayBoard chkReg1/chkReg2 settings:');
  frontSettings.forEach(f => {
    console.log(`  Group ${f.GroupId || 'null'}: chkEnglish=${f.chkEnglish}, chkReg1=${f.chkReg1}, chkReg2=${f.chkReg2}`);
  });

  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });