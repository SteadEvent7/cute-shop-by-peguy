import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const minPrice = Number(searchParams.get("minPrice") || 0);
  const maxPrice = Number(searchParams.get("maxPrice") || 999999999);
  const sort = searchParams.get("sort") || "popular";

  const orderBy =
    sort === "price-asc"
      ? { price: "asc" as const }
      : sort === "price-desc"
        ? { price: "desc" as const }
        : { soldCount: "desc" as const };

  const products = await prisma.product.findMany({
    where: {
      AND: [
        q
          ? {
              OR: [
                { name: { contains: q } },
                { description: { contains: q } },
              ],
            }
          : {},
        category ? { category: { slug: category } } : {},
        { price: { gte: minPrice, lte: maxPrice } },
      ],
    },
    include: {
      category: true,
      reviews: true,
    },
    orderBy,
  });

  return NextResponse.json({ products });
}
