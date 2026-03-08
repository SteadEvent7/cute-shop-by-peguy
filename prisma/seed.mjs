import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const categories = [
    { name: "Électronique", slug: "electronique" },
    { name: "Téléphones", slug: "telephones" },
    { name: "Ordinateurs", slug: "ordinateurs" },
    { name: "Vêtements", slug: "vetements" },
    { name: "Maison", slug: "maison" },
    { name: "Accessoires", slug: "accessoires" },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name },
      create: category,
    });
  }

  const allCategories = await prisma.category.findMany();

  const products = [
    {
      name: "Smartphone Pro X",
      slug: "smartphone-pro-x",
      description: "Smartphone performant avec caméra avancée et batterie longue durée.",
      price: 499,
      stock: 35,
      category: "telephones",
      imageUrls: [
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9",
      ],
      isFeatured: true,
    },
    {
      name: "Laptop Business 14",
      slug: "laptop-business-14",
      description: "Ordinateur portable léger idéal pour entreprise et télétravail.",
      price: 899,
      stock: 20,
      category: "ordinateurs",
      imageUrls: [
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853",
      ],
      isFeatured: true,
    },
    {
      name: "Casque Audio Premium",
      slug: "casque-audio-premium",
      description: "Casque bluetooth avec réduction de bruit et son immersif.",
      price: 120,
      stock: 50,
      category: "electronique",
      imageUrls: [
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
      ],
      isFeatured: false,
    },
    {
      name: "T-shirt Urban",
      slug: "t-shirt-urban",
      description: "T-shirt confortable et moderne pour un style quotidien.",
      price: 24,
      stock: 100,
      category: "vetements",
      imageUrls: [
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab",
      ],
      isFeatured: false,
    },
    {
      name: "Lampe Design Maison",
      slug: "lampe-design-maison",
      description: "Lampe décorative moderne pour salon et chambre.",
      price: 39,
      stock: 60,
      category: "maison",
      imageUrls: [
        "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15",
      ],
      isFeatured: false,
    },
    {
      name: "Montre Connectée Fit",
      slug: "montre-connectee-fit",
      description: "Montre intelligente avec suivi santé, sport et notifications.",
      price: 149,
      stock: 45,
      category: "accessoires",
      imageUrls: [
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
      ],
      isFeatured: true,
    },
  ];

  for (const product of products) {
    const category = allCategories.find((c) => c.slug === product.category);
    if (!category) continue;

    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        imageUrls: product.imageUrls,
        isFeatured: product.isFeatured,
        categoryId: category.id,
      },
      create: {
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: product.price,
        stock: product.stock,
        imageUrls: product.imageUrls,
        isFeatured: product.isFeatured,
        categoryId: category.id,
      },
    });
  }

  const adminPassword = await bcrypt.hash("Admin@123", 10);
  await prisma.user.upsert({
    where: { email: "admin@peguyshop.com" },
    update: {
      firstName: "Admin",
      lastName: "Peguy",
      phone: "0999999999",
      role: UserRole.ADMIN,
      passwordHash: adminPassword,
      address: "Kinshasa",
      city: "Kinshasa",
      country: "RDC",
    },
    create: {
      firstName: "Admin",
      lastName: "Peguy",
      email: "admin@peguyshop.com",
      phone: "0999999999",
      role: UserRole.ADMIN,
      passwordHash: adminPassword,
      address: "Kinshasa",
      city: "Kinshasa",
      country: "RDC",
    },
  });

  console.log("Seed terminé ✅");
  console.log("Compte admin: admin@peguyshop.com / Admin@123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
