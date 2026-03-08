import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { randomBytes, timingSafeEqual } from "crypto";

const CSRF_COOKIE = "csrf_token";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export async function issueCsrfToken() {
  const token = randomBytes(32).toString("hex");
  const store = await cookies();

  store.set(CSRF_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return token;
}

export async function verifyCsrf(req: NextRequest | Request) {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    return true;
  }

  const originHeader = req.headers.get("origin");
  const hostHeader = req.headers.get("host");

  if (originHeader && hostHeader) {
    try {
      const origin = new URL(originHeader);
      if (origin.host !== hostHeader) {
        return false;
      }
    } catch {
      return false;
    }
  }

  const store = await cookies();
  const cookieToken = store.get(CSRF_COOKIE)?.value;
  const headerToken = req.headers.get("x-csrf-token");

  if (!cookieToken || !headerToken) {
    return false;
  }

  const cookieBuffer = Buffer.from(cookieToken);
  const headerBuffer = Buffer.from(headerToken);

  if (cookieBuffer.length !== headerBuffer.length) {
    return false;
  }

  return timingSafeEqual(cookieBuffer, headerBuffer);
}
