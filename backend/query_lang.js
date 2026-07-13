import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function main() {
  const langDetails = await prisma.languageDetail.findMany({});
  console.log("=== Language Details ===");
  console.log(JSON.stringify(langDetails, null, 2));
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  prisma.$disconnect();
});
