import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { productSchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";
import { verifyCsrf } from "@/lib/csrf";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isValidCsrf = await verifyCsrf(req);
    if (!isValidCsrf) {
      return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
    }

    await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const parsed = productSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Produit invalide" }, { status: 400 });
    }

    const data = parsed.data;

    const product = await prisma.product.update({
      where: { id },
      data: {
        name: data.name,
        slug: slugify(data.name),
        description: data.description,
        price: data.price,
        stock: data.stock,
        categoryId: data.categoryId,
        imageUrls: data.imageUrls,
        isFeatured: data.isFeatured || false,
      },
    });

    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: "Accès admin requis" }, { status: 403 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isValidCsrf = await verifyCsrf(req);
    if (!isValidCsrf) {
      return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
    }

    await requireAdmin();
    const { id } = await params;

    await prisma.product.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Accès admin requis" }, { status: 403 });
  }
}
