import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();

    const [orderCount, usersCount, productsCount, todaySalesRaw, topProducts] = await Promise.all([
      prisma.order.count(),
      prisma.user.count(),
      prisma.product.count(),
      prisma.order.aggregate({
        _sum: { total: true },
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      prisma.product.findMany({
        orderBy: { soldCount: "desc" },
        take: 5,
      }),
    ]);

    const dailySales = Number(todaySalesRaw._sum.total || 0);

    return NextResponse.json({
      stats: {
        orderCount,
        usersCount,
        productsCount,
        dailySales,
        topProducts,
      },
    });
  } catch {
    return NextResponse.json({ error: "Accès admin requis" }, { status: 403 });
  }
}
