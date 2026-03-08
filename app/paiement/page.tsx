"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getCart, saveCart, type CartItem } from "@/lib/cart";
import { money } from "@/lib/utils";
import { csrfFetch } from "@/lib/client-fetch";

export default function PaiementPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("Kinshasa");
  const [shippingCountry, setShippingCountry] = useState("RDC");
  const [shippingPhone, setShippingPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("MPESA");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;

        if (!data.user) {
          router.replace("/connexion?next=%2Fpaiement");
          return;
        }

        setItems(getCart());
        setIsReady(true);
      })
      .catch(() => {
        if (active) {
          router.replace("/connexion?next=%2Fpaiement");
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  const total = useMemo(() => items.reduce((acc, item) => acc + item.price * item.quantity, 0), [items]);

  if (!isReady) {
    return <p>Vérification de votre compte...</p>;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await csrfFetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        shippingAddress,
        shippingCity,
        shippingCountry,
        shippingPhone,
        paymentMethod,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setLoading(false);
      setError(data.error || "Erreur de commande");
      return;
    }

    if (data.paymentUrl) {
      window.location.href = data.paymentUrl;
      return;
    }

    saveCart([]);
    router.push(`/suivi-commande?order=${data.order.orderNumber}`);
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-black/10 bg-white p-6">
        <h1 className="text-2xl font-bold">Paiement</h1>
        <input placeholder="Adresse de livraison" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} required />
        <input placeholder="Ville" value={shippingCity} onChange={(e) => setShippingCity(e.target.value)} required />
        <input placeholder="Pays" value={shippingCountry} onChange={(e) => setShippingCountry(e.target.value)} required />
        <input placeholder="Téléphone" value={shippingPhone} onChange={(e) => setShippingPhone(e.target.value)} required />

        <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
          <option value="MPESA">M-Pesa</option>
          <option value="AIRTEL_MONEY">Airtel Money</option>
          <option value="ORANGE_MONEY">Orange Money</option>
          <option value="CARD">Carte bancaire</option>
          <option value="CASH_ON_DELIVERY">Paiement à la livraison</option>
        </select>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading || items.length === 0} className="rounded bg-pink-600 px-4 py-2 font-semibold text-white">
          {loading ? "Traitement..." : "Confirmer la commande"}
        </button>
      </form>

      <div className="space-y-3 rounded-xl border border-black/10 bg-white p-6">
        <h2 className="text-xl font-bold">Résumé</h2>
        {items.map((item) => (
          <div key={item.productId} className="flex justify-between text-sm">
            <span>
              {item.name} x {item.quantity}
            </span>
            <span>{money(item.price * item.quantity)}</span>
          </div>
        ))}
        <hr className="border-black/10" />
        <p className="text-lg font-bold">Total: {money(total)}</p>
      </div>
    </div>
  );
}
