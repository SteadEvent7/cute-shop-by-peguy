import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";

export async function POST(req: Request) {
  const isValidCsrf = await verifyCsrf(req);
  if (!isValidCsrf) {
    return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
  }

  await clearSession();
  return NextResponse.json({ ok: true });
}
