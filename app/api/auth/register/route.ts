import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { verifyCsrf } from "@/lib/csrf";
import { sendRegistrationOtpEmail } from "@/lib/email";

function generateOtpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function hashOtpCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

export async function POST(req: Request) {
  const isValidCsrf = await verifyCsrf(req);
  if (!isValidCsrf) {
    return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { firstName, lastName, email, phone, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { phone }],
    },
  });

  if (existing) {
    return NextResponse.json({ error: "Email ou téléphone déjà utilisé" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const code = generateOtpCode();
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.registrationChallenge.deleteMany({
    where: {
      OR: [{ email }, { phone }],
    },
  });

  const challenge = await prisma.registrationChallenge.create({
    data: {
      firstName,
      lastName,
      email,
      phone,
      passwordHash,
      codeHash,
      otpSentAt: new Date(),
      expiresAt,
    },
  });

  try {
    await sendRegistrationOtpEmail({
      to: email,
      fullName: `${firstName} ${lastName}`,
      code,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SMTP_NOT_CONFIGURED" && process.env.NODE_ENV !== "production") {
      return NextResponse.json({
        challengeId: challenge.id,
        email,
        devCode: code,
        message: "SMTP non configuré en local: utilisez le code de test pour valider l'inscription",
      });
    }

    await prisma.registrationChallenge.delete({ where: { id: challenge.id } });
    return NextResponse.json({ error: "Impossible d'envoyer le code de vérification" }, { status: 500 });
  }

  return NextResponse.json({
    challengeId: challenge.id,
    email,
    message: "Code de vérification envoyé par email",
  });
}
