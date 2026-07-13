/**
 * Database Seed Script
 * Populates the database with initial data including admin user
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@bris.local',
      password: hashedPassword,
      role: 'admin',
      isActive: true,
      updatedAt: new Date(),
    },
  });

  console.log('✅ Created admin user:', adminUser.username);

  // Create sample language entries
  const languages = [
    { LanguageName: 'English', LanguageCode: 'en', IsDefault: true },
    { LanguageName: 'Hindi', LanguageCode: 'hi', IsDefault: false },
    { LanguageName: 'Telugu', LanguageCode: 'te', IsDefault: false },
  ];

  for (const lang of languages) {
    await prisma.languageDetail.upsert({
      where: { LanguageName: lang.LanguageName },
      update: {},
      create: lang,
    });
  }

  console.log('✅ Created sample languages');

  // Create default Internal Display Board settings
  // Matches .NET defaults: all languages enabled, FONT_16_BOLD, SCROLL_FULL positions
  await prisma.internalDisplayBoard.upsert({
    where: { id: 1 },
    update: {
      chkReg1: true,
      chkReg2: true,
    },
    create: {
      id: 1,
      ChkRoute: false,
      ChkSrc: true,
      ChkDes: true,
      ChkVia: true,
      RoutePos: 0,
      RouteFont: 1,
      RouteSpeed: 0,
      SrcPos: 0,
      SrcFont: 1,
      SrcSpeed: 0,
      DesPos: 0,
      DesFont: 1,
      DesSpeed: 0,
      ViaPos: 0,
      ViaFont: 1,
      ViaSpeed: 0,
      chkEnglish: true,
      chkReg1: true,
      chkReg2: true,
      Reg1Font: 1,
      Reg1Pos: 0,
      Reg1Speed: 0,
      Reg2Font: 1,
      Reg2Pos: 0,
      Reg2Speed: 0,
    },
  });

  console.log('✅ Created default internal display board settings');

  // Update existing InternalDisplayBoard records to enable regional languages
  await prisma.internalDisplayBoard.updateMany({
    where: {},
    data: {
      chkReg1: true,
      chkReg2: true,
      SrcFont: 1,
      DesFont: 1,
      ViaFont: 1,
      Reg1Font: 1,
      Reg2Font: 1,
    },
  });

  console.log('✅ Enabled regional languages on all internal display board records');

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });