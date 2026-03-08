import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCsrf } from "@/lib/csrf";
import { sendRegistrationOtpEmail } from "@/lib/email";

function generateOtpCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function hashOtpCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

const RESEND_COOLDOWN_SECONDS = 60;

export async function POST(req: Request) {
  const isValidCsrf = await verifyCsrf(req);
  if (!isValidCsrf) {
    return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
  }

  const body = await req.json();
  const challengeId = typeof body?.challengeId === "string" ? body.challengeId : "";

  if (!challengeId) {
    return NextResponse.json({ error: "Session de vérification invalide" }, { status: 400 });
  }

  const challenge = await prisma.registrationChallenge.findUnique({
    where: { id: challengeId },
  });

  if (!challenge) {
    return NextResponse.json({ error: "Session d'inscription introuvable" }, { status: 404 });
  }

  const now = new Date();
  const nextAllowedAt = new Date(challenge.otpSentAt.getTime() + RESEND_COOLDOWN_SECONDS * 1000);

  if (now < nextAllowedAt) {
    const retryAfterSeconds = Math.ceil((nextAllowedAt.getTime() - now.getTime()) / 1000);
    return NextResponse.json(
      {
        error: `Veuillez patienter ${retryAfterSeconds}s avant de renvoyer un nouveau code`,
        retryAfterSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSeconds) },
      },
    );
  }

  const code = generateOtpCode();
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.registrationChallenge.update({
    where: { id: challenge.id },
    data: {
      codeHash,
      otpSentAt: now,
      expiresAt,
      attempts: 0,
    },
  });

  try {
    await sendRegistrationOtpEmail({
      to: challenge.email,
      fullName: `${challenge.firstName} ${challenge.lastName}`,
      code,
    });
  } catch {
    return NextResponse.json({ error: "Impossible de renvoyer le code" }, { status: 500 });
  }

  return NextResponse.json({ message: "Nouveau code envoyé" });
}
