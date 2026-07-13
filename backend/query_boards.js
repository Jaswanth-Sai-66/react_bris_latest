import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function main() {
  const front = await prisma.frontDisplayBoard.findFirst({});
  const side = await prisma.sideDisplayBoard.findFirst({});
  const rear = await prisma.rearDisplayBoard.findFirst({});
  console.log("=== Front ===");
  console.log(JSON.stringify(front, null, 2));
  console.log("=== Side ===");
  console.log(JSON.stringify(side, null, 2));
  console.log("=== Rear ===");
  console.log(JSON.stringify(rear, null, 2));
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  prisma.$disconnect();
});
