import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { verifyRegistrationSchema } from "@/lib/validators";
import { verifyCsrf } from "@/lib/csrf";

function hashOtpCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export async function POST(req: Request) {
  const isValidCsrf = await verifyCsrf(req);
  if (!isValidCsrf) {
    return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = verifyRegistrationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Code invalide" }, { status: 400 });
  }

  const { challengeId, code } = parsed.data;

  const challenge = await prisma.registrationChallenge.findUnique({
    where: { id: challengeId },
  });

  if (!challenge) {
    return NextResponse.json({ error: "Session d'inscription introuvable" }, { status: 404 });
  }

  if (challenge.expiresAt < new Date()) {
    await prisma.registrationChallenge.delete({ where: { id: challenge.id } });
    return NextResponse.json({ error: "Code expiré, recommencez l'inscription" }, { status: 410 });
  }

  if (challenge.attempts >= 5) {
    await prisma.registrationChallenge.delete({ where: { id: challenge.id } });
    return NextResponse.json({ error: "Trop de tentatives, recommencez l'inscription" }, { status: 429 });
  }

  const incomingHash = hashOtpCode(code);

  if (incomingHash !== challenge.codeHash) {
    await prisma.registrationChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    return NextResponse.json({ error: "Code de vérification incorrect" }, { status: 400 });
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: challenge.email }, { phone: challenge.phone }],
    },
  });

  if (existing) {
    await prisma.registrationChallenge.delete({ where: { id: challenge.id } });
    return NextResponse.json({ error: "Compte déjà existant" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      firstName: challenge.firstName,
      lastName: challenge.lastName,
      email: challenge.email,
      phone: challenge.phone,
      passwordHash: challenge.passwordHash,
    },
  });

  await prisma.registrationChallenge.delete({ where: { id: challenge.id } });
  await createSession(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
}
