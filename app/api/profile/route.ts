import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";

export async function GET() {
  try {
    const user = await requireUser();

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });

    if (!profile) {
      return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        id: profile.id,
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        country: profile.country,
        role: profile.role,
        orders: profile.orders,
      },
    });
  } catch {
    return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  }
}

export async function PUT(req: Request) {
  try {
    const isValidCsrf = await verifyCsrf(req);
    if (!isValidCsrf) {
      return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
    }

    const user = await requireUser();
    const body = await req.json();

    const data: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      address?: string;
      city?: string;
      country?: string;
      passwordHash?: string;
    } = {};

    if (typeof body.firstName === "string") data.firstName = body.firstName;
    if (typeof body.lastName === "string") data.lastName = body.lastName;
    if (typeof body.phone === "string") data.phone = body.phone;
    if (typeof body.address === "string") data.address = body.address;
    if (typeof body.city === "string") data.city = body.city;
    if (typeof body.country === "string") data.country = body.country;

    if (typeof body.newPassword === "string" && body.newPassword.length >= 6) {
      data.passwordHash = await bcrypt.hash(body.newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
    });

    return NextResponse.json({
      profile: {
        id: updated.id,
        firstName: updated.firstName,
        lastName: updated.lastName,
        email: updated.email,
        phone: updated.phone,
        address: updated.address,
        city: updated.city,
        country: updated.country,
        role: updated.role,
      },
    });
  } catch {
    return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  }
}
