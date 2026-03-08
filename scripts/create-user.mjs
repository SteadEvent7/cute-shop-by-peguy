import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "client@peguyshop.com";
  const phone = "0970001122";
  const password = "Client@123";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      firstName: "Client",
      lastName: "Peguy",
      phone,
      passwordHash,
      role: UserRole.USER,
    },
    create: {
      firstName: "Client",
      lastName: "Peguy",
      email,
      phone,
      passwordHash,
      role: UserRole.USER,
      country: "RDC",
      city: "Kinshasa",
    },
  });

  console.log("USER_CREATED", JSON.stringify({
    id: user.id,
    email: user.email,
    phone: user.phone,
    role: user.role,
    password,
  }));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
