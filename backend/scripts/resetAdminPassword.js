import bcrypt from "bcryptjs";
import prisma from "../src/config/database.js";

async function resetPassword() {
  const newHash = await bcrypt.hash("admin123", 10);

  await prisma.user.update({
    where: { username: "admin" },
    data: { password: newHash }
  });

  console.log("✅ Admin password updated");
}

resetPassword()
  .catch(console.error)
  .finally(() => prisma.$disconnect());