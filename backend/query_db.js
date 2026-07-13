import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function main() {
  const route = await prisma.routeDetail.findFirst({
    where: { RouteName: "281" }
  });
  console.log("=== Route 281 ===");
  console.log(JSON.stringify(route, null, 2));

  const stops = await prisma.stopDetail.findMany({});
  console.log("=== Stops Count ===", stops.length);
  const filteredStops = stops.filter(s => 
    ["Kushaiguda", "Chakripuram", "Nagaaram", "ECIL", "Rampally"].some(n => 
      s.StopName.includes(n)
    )
  );
  console.log("=== Filtered Stops ===");
  console.log(JSON.stringify(filteredStops, null, 2));
  
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  prisma.$disconnect();
});
