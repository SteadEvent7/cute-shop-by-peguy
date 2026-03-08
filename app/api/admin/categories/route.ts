import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { verifyCsrf } from "@/lib/csrf";

export async function GET() {
  try {
    await requireAdmin();

    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ categories });
  } catch {
    return NextResponse.json({ error: "Accès admin requis" }, { status: 403 });
  }
}

export async function POST(req: Request) {
  try {
    const isValidCsrf = await verifyCsrf(req);
    if (!isValidCsrf) {
      return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
    }

    await requireAdmin();
    const body = await req.json();

    if (!body?.name || typeof body.name !== "string") {
      return NextResponse.json({ error: "Nom de catégorie requis" }, { status: 400 });
    }

    const category = await prisma.category.create({
      data: {
        name: body.name,
        slug: slugify(body.name),
      },
    });

    return NextResponse.json({ category });
  } catch {
    return NextResponse.json({ error: "Accès admin requis" }, { status: 403 });
  }
}
