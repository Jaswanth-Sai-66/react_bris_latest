/**
 * Database Seed Script
 * Creates default admin user
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create default admin user
  const hashedPassword = await bcrypt.hash('user', 10);
  
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@bris.local',
      password: hashedPassword,
      role: 'admin',
      updatedAt: new Date(),
    },
  });

  console.log('✅ Default admin user created:');
  console.log('   Username: admin');
  console.log('   Password: user');
  console.log('   Role: admin');

  // Create default language entries
  // LanguageDetail uses id for upsert, font fields match .NET schema
  // Font defaults: Telugu→Gautami, Hindi→Mangal (matches original .NET frmFont.cs behavior)
  const languages = [
    { id: 1, chkLang1: true, lang1Name: 'Telugu', chkLang2: true, lang2Name: 'Hindi',
      // Telugu (Reg1/lang1) font defaults - Gautami
      lang1FullBoldFont: 'Gautami', lang1FullBoldSize: 11, lang1FullBoldHeight: -7,
      lang1FullRegFont: 'Gautami', lang1FullRegSize: 10, lang1FullRegHeight: -5,
      lang1HalfBoldFont: 'Gautami', lang1HalfBoldSize: 11, lang1HalfBoldHeight: -7,
      lang1HalfRegFont: 'Gautami', lang1HalfRegSize: 10, lang1HalfRegHeight: -5,
      // Hindi (Reg2/lang2) font defaults - Mangal
      lang2FullBoldFont: 'Mangal', lang2FullBoldSize: 10, lang2FullBoldHeight: -5,
      lang2FullRegFont: 'Mangal', lang2FullRegSize: 10, lang2FullRegHeight: -5,
      lang2HalfBoldFont: 'Mangal', lang2HalfBoldSize: 10, lang2HalfBoldHeight: -5,
      lang2HalfRegFont: 'Mangal', lang2HalfRegSize: 10, lang2HalfRegHeight: -5,
      chkRouteLang1: true, chkRouteLang2: true, chkEnglishLang: true,
      chkCurEngLine1: true, chkCurEngLine2: true, chkCurReg1Line1: true, chkCurReg1Line2: true,
      chkCurReg2Line1: true, chkCurReg2Line2: true, chkNextEngLine1: true, chkNextEngLine2: true,
      chkNextReg1Line1: true, chkNextReg1Line2: true, chkNextReg2Line1: true, chkNextReg2Line2: true,
      chkArrEngLine1: true, chkArrEngLine2: true, chkArrReg1Line1: true, chkArrReg1Line2: true,
      chkArrReg2Line1: true, chkArrReg2Line2: true, chkAnnReg1Line1: true, chkAnnReg1Line2: true,
      chkAnnReg2Line1: true, chkAnnReg2Line2: true, chkCurSlogan1: true, chkCurSlogan2: true,
      chkCurSlogan3: true, chkCurSlogan4: true, chkNextSlogan1: true, chkNextSlogan2: true,
      chkNextSlogan3: true, chkNextSlogan4: true, chkArrSlogan1: true, chkArrSlogan2: true,
      chkArrSlogan3: true, chkArrSlogan4: true, curEngLine1Pos: 0, curEngLine2Pos: 1,
      curReg1Line1Pos: 0, curReg1Line2Pos: 1, curReg2Line1Pos: 0, curReg2Line2Pos: 1,
      nextEngLine1Pos: 0, nextEngLine2Pos: 1, nextReg1Line1Pos: 0, nextReg1Line2Pos: 1,
      nextReg2Line1Pos: 0, nextReg2Line2Pos: 1, arrEngLine1Pos: 0, arrEngLine2Pos: 1,
      arrReg1Line1Pos: 0, arrReg1Line2Pos: 1, arrReg2Line1Pos: 0, arrReg2Line2Pos: 1,
      curReg1Line1Speed: 2, curReg1Line2Speed: 2, curReg2Line1Speed: 2, curReg2Line2Speed: 2,
      nextReg1Line1Speed: 2, nextReg1Line2Speed: 2, nextReg2Line1Speed: 2, nextReg2Line2Speed: 2,
      arrReg1Line1Speed: 2, arrReg1Line2Speed: 2, arrReg2Line1Speed: 2, arrReg2Line2Speed: 2,
      curReg1Line1Font: 0, curReg1Line2Font: 0, curReg2Line1Font: 0, curReg2Line2Font: 0,
      nextReg1Line1Font: 0, nextReg1Line2Font: 0, nextReg2Line1Font: 0, nextReg2Line2Font: 0,
      arrReg1Line1Font: 0, arrReg1Line2Font: 0, arrReg2Line1Font: 0, arrReg2Line2Font: 0 },
  ];

  for (const lang of languages) {
    await prisma.languageDetail.upsert({
      where: { id: lang.id },
      update: {},
      create: lang,
    });
  }

  console.log('✅ Default languages seeded: English, Hindi, Telugu');

  // Create default CurNxtArrStop labels
  await prisma.defCurNxtArrStop.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      EngCurStop: 'Current Stop Is',
      Reg1CurStop: 'प्रसस्तुत स्टॉप',
      Reg2CurStop: 'ప్రస్తుత స్టాప్',
      EngNxtStop: 'Next Stop Is',
      Reg1NxtStop: 'अगला स्टॉप',
      Reg2NxtStop: 'తరువాత స్టాప్',
      EngArrStop: 'Arriving Stop Is',
      Reg1ArrStop: 'आनेवाली स्टॉप',
      Reg2ArrStop: 'రాబోయే స్టాప్',
    },
  });

  console.log('✅ Default stop labels seeded');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });