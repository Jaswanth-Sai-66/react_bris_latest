import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function main() {
  const front = await prisma.frontDisplayBoard.findMany({});
  const group = await prisma.groupDetail.findMany({});
  console.log("=== Groups ===");
  console.log(JSON.stringify(group, null, 2));
  console.log("=== Front Boards ===");
  console.log(JSON.stringify(front, null, 2));
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  prisma.$disconnect();
});
