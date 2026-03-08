"use client";

import { useEffect, useState } from "react";
import { money } from "@/lib/utils";
import { csrfFetch } from "@/lib/client-fetch";

type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country?: string;
  orders: { id: string; orderNumber: string; total: string; status: string; createdAt: string }[];
};

export default function ProfilPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) setProfile(data.profile);
        else setError("Connexion requise");
      });
  }, []);

  if (!profile && !error) return <p>Chargement du profil...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    const res = await csrfFetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "Erreur de mise à jour");
      return;
    }

    setProfile((prev) => (prev ? { ...prev, ...data.profile } : prev));
    setMessage("Profil mis à jour");
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-black/10 bg-white p-6">
        <h1 className="text-2xl font-bold">Mon profil</h1>
        <input name="firstName" defaultValue={profile!.firstName} placeholder="Prénom" />
        <input name="lastName" defaultValue={profile!.lastName} placeholder="Nom" />
        <input name="phone" defaultValue={profile!.phone} placeholder="Téléphone" />
        <input name="address" defaultValue={profile!.address || ""} placeholder="Adresse" />
        <input name="city" defaultValue={profile!.city || ""} placeholder="Ville" />
        <input name="country" defaultValue={profile!.country || "RDC"} placeholder="Pays" />
        <input name="newPassword" type="password" placeholder="Nouveau mot de passe" />
        <button type="submit" className="rounded bg-black px-4 py-2 font-semibold text-white">
          Enregistrer
        </button>
        {message && <p className="text-sm text-green-700">{message}</p>}
      </form>

      <div className="rounded-xl border border-black/10 bg-white p-6">
        <h2 className="mb-4 text-xl font-bold">Mes commandes</h2>
        <div className="space-y-2">
          {profile!.orders.length === 0 && <p className="text-sm text-black/60">Aucune commande pour le moment.</p>}
          {profile!.orders.map((order) => (
            <div key={order.id} className="rounded-md border border-black/10 p-3 text-sm">
              <p className="font-semibold">#{order.orderNumber}</p>
              <p>Statut: {order.status}</p>
              <p>Total: {money(order.total)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
