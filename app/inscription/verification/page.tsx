"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { csrfFetch } from "@/lib/client-fetch";

export default function VerificationInscriptionPage() {
  const router = useRouter();
  const [code, setCode] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("devCode") || "";
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const params = useMemo(() => {
    if (typeof window === "undefined") {
      return { challengeId: "", email: "", nextPath: "/" };
    }

    const search = new URLSearchParams(window.location.search);
    const challengeId = search.get("challenge") || "";
    const email = search.get("email") || "";
    const devCode = search.get("devCode") || "";
    const next = search.get("next");
    const nextPath = next && next.startsWith("/") ? next : "/";

    return { challengeId, email, nextPath, devCode };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }

    const interval = setInterval(() => {
      setCooldown((current) => (current <= 1 ? 0 : current - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [cooldown]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!params.challengeId) {
      setError("Session de vérification invalide");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setError("Le code doit contenir 6 chiffres");
      return;
    }

    setLoading(true);

    const res = await csrfFetch("/api/auth/register/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challengeId: params.challengeId,
        code,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setLoading(false);
      setError(data.error || "Vérification impossible");
      return;
    }

    router.push(params.nextPath);
  }

  async function onResendCode() {
    setError("");
    setSuccess("");

    if (!params.challengeId) {
      setError("Session de vérification invalide");
      return;
    }

    setResendLoading(true);

    const res = await csrfFetch("/api/auth/register/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId: params.challengeId }),
    });

    const data = await res.json();
    setResendLoading(false);

    const retryAfterHeader = Number(res.headers.get("Retry-After") || 0);
    const retryAfterSeconds =
      typeof data?.retryAfterSeconds === "number" && data.retryAfterSeconds > 0
        ? data.retryAfterSeconds
        : retryAfterHeader > 0
          ? retryAfterHeader
          : 0;

    if (!res.ok) {
      if (retryAfterSeconds > 0) {
        setCooldown(retryAfterSeconds);
      }
      setError(data.error || "Impossible de renvoyer le code");
      return;
    }

    setSuccess("Un nouveau code a été envoyé à votre adresse email.");
    setCooldown(retryAfterSeconds > 0 ? retryAfterSeconds : 60);
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-black/10 bg-white p-6">
      <h1 className="mb-2 text-2xl font-bold">Vérification email</h1>
      <p className="mb-4 text-sm text-black/70">
        Entrez le code à 6 chiffres envoyé à {params.email || "votre adresse email"}.
      </p>
      {params.devCode && (
        <p className="mb-4 rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-700">
          Mode local: SMTP non configuré, code de test pré-rempli.
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <input
          placeholder="Code de vérification"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          required
        />

        {error && <p className="text-sm text-red-600">{error}</p>}
        {success && <p className="text-sm text-green-700">{success}</p>}

        <button type="submit" disabled={loading} className="w-full rounded bg-pink-600 px-4 py-2 font-semibold text-white">
          {loading ? "Vérification..." : "Valider le code"}
        </button>

        <button
          type="button"
          onClick={onResendCode}
          disabled={resendLoading || cooldown > 0}
          className="w-full rounded border border-black/20 px-4 py-2 text-sm font-semibold"
        >
          {resendLoading
            ? "Envoi en cours..."
            : cooldown > 0
              ? `Renvoyer le code (${cooldown}s)`
              : "Renvoyer le code"}
        </button>
      </form>

      <p className="mt-4 text-sm">
        Code expiré ? <Link href="/inscription" className="font-semibold text-pink-600">Recommencer l&apos;inscription</Link>
      </p>
    </div>
  );
}
