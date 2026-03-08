"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { csrfFetch } from "@/lib/client-fetch";

export default function InscriptionPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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

    const res = await csrfFetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, email, phone, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setLoading(false);
      setError(data.error || "Erreur d'inscription");
      return;
    }

    const devCodeParam = data?.devCode ? `&devCode=${encodeURIComponent(data.devCode)}` : "";
    router.push(
      `/inscription/verification?challenge=${encodeURIComponent(data.challengeId)}&email=${encodeURIComponent(email)}&next=${encodeURIComponent(nextPath)}${devCodeParam}`,
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-black/10 bg-white p-6">
      <h1 className="mb-4 text-2xl font-bold">Inscription</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <input placeholder="Nom" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
        <input placeholder="Prénom" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
        <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input placeholder="Téléphone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <input placeholder="Mot de passe" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded bg-pink-600 px-4 py-2 font-semibold text-white">
          {loading ? "Création..." : "Créer mon compte"}
        </button>
      </form>
      <p className="mt-4 text-sm">
        Déjà inscrit ?{" "}
        <Link href={`/connexion?next=${encodeURIComponent(nextPath)}`} className="font-semibold text-pink-600">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
