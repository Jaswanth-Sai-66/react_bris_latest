import axios from 'axios';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const route = await prisma.RouteDetail.findUnique({ where: { RouteName: '281' } });
  const front = await prisma.FrontDisplayBoard.findFirst({ where: { groupID: route.groupId } });
  const stops = (await prisma.stopDetail.findMany({}))
    .filter(s => s.Latitude && s.Longitude)
    .map(s => ({ StopName: s.StopName, Reg1StopName: s.Reg1StopName || "", Reg2StopName: s.Reg2StopName || "", FileName: s.StopName.toLowerCase().replace(/\s+/g, '') }));

  const req = {
    Routes: [{
      RouteName: route.RouteName, RouteNo: route.RouteNo || route.RouteName,
      SrcName: route.SrcName, DesName: route.DesName, ViaName: route.ViaName,
      Reg1SrcName: route.Reg1SrcName || "", Reg1DesName: route.Reg1DesName || "", Reg1ViaName: route.Reg1ViaName || "",
      Reg2SrcName: route.Reg2SrcName || "", Reg2DesName: route.Reg2DesName || "", Reg2ViaName: route.Reg2ViaName || "",
      DataSave: true
    }],
    BoardSettings: {
      Front: {
        chkEnglish: front.chkEnglish, chkReg1: true, chkReg2: false,
        chkReg1Src: false, chkReg1Des: false, chkReg1Via: true,
        chkReg2Src: false, chkReg2Des: false, chkReg2Via: false,
        chkRegRouteLang1: front.chkRegRouteLang1, chkRegRouteLang2: front.chkRegRouteLang2,
        routeFont: front.routeFont, routePos: front.routePos, routeSpeed: front.routeSpeed,
        srcFont: front.srcFont, srcPos: front.srcPos, srcSpeed: front.srcSpeed,
        desFont: front.desFont, desPos: front.desPos, desSpeed: front.desSpeed,
        viaFont: front.viaFont, viaPos: front.viaPos, viaSpeed: front.viaSpeed
      }, Side: null, Rear: null, Internal: null
    },
    Stops: stops, Slogans: []
  };

  console.log('Reg1:', JSON.stringify({ src: req.Routes[0].Reg1SrcName, des: req.Routes[0].Reg1DesName, via: req.Routes[0].Reg1ViaName }));
  console.log('Board:', JSON.stringify({ chkReg1: front.chkReg1, chkReg2: front.chkReg2, chkEnglish: front.chkEnglish }));

  try {
    const res = await axios.post('http://localhost:5155/api/packet/export', req, { timeout: 30000 });
    const files = res.data.files || res.data.Files;
    const fdbFile = files.find(f => (f.Name || f.name).endsWith('.fdb'));
    if (fdbFile) {
      const data = Buffer.from(fdbFile.Base64Data || fdbFile.base64Data, 'base64');
      fs.writeFileSync('C:\\Users\\csmsm\\OneDrive\\Desktop\\compare\\281_fixed.fdb', data);
      console.log('FDB saved:', data.length, 'bytes');
      const net = fs.readFileSync('C:\\Users\\csmsm\\OneDrive\\Desktop\\compare\\.net\\281.fdb');
      console.log('NET size:', net.length);
      let mismatches = 0;
      const minLen = Math.min(data.length, net.length);
      const diffs = [];
      for (let i = 0; i < minLen; i++) {
        if (data[i] !== net[i]) {
          mismatches++;
          if (diffs.length < 10) diffs.push(`${i}: 0x${data[i].toString(16).padStart(2,'0')} vs 0x${net[i].toString(16).padStart(2,'0')}`);
        }
      }
      console.log('Size diff:', data.length - net.length);
      console.log('Mismatches:', mismatches, 'of', minLen);
      if (diffs.length) console.log('First diffs:', diffs.join(', '));
    }
  } catch (e) {
    if (e.response?.data?.errors) console.log('Validation errors:', JSON.stringify(e.response.data.errors));
    console.error(e.response?.data || e.message);
  }

  await prisma.$disconnect();
}
main();
