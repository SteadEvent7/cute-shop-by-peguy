"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { csrfFetch } from "@/lib/client-fetch";

export default function ConnexionPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const nextPath = useMemo(() => {
    if (typeof window === "undefined") return "/";
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && next.startsWith("/")) {
      return next;
    }
    return "/";
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await csrfFetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setLoading(false);
      setError(data.error || "Erreur de connexion");
      return;
    }

    router.push(nextPath);
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-black/10 bg-white p-6">
      <h1 className="mb-4 text-2xl font-bold">Connexion</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <input placeholder="Email ou téléphone" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
        <input placeholder="Mot de passe" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded bg-black px-4 py-2 font-semibold text-white">
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>
      <p className="mt-4 text-sm">
        Pas de compte ?{" "}
        <Link href={`/inscription?next=${encodeURIComponent(nextPath)}`} className="font-semibold text-pink-600">
          Créer un compte
        </Link>
      </p>
    </div>
  );
}
