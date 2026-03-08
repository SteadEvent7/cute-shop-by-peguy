"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CartItem, getCart, saveCart } from "@/lib/cart";
import { money } from "@/lib/utils";

export default function PanierPage() {
  const [items, setItems] = useState<CartItem[]>(() => getCart());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => setIsAuthenticated(Boolean(data.user)))
      .catch(() => setIsAuthenticated(false));
  }, []);

  const total = useMemo(() => items.reduce((acc, item) => acc + item.price * item.quantity, 0), [items]);

  function updateQuantity(productId: string, quantity: number) {
    const next = items.map((item) =>
      item.productId === productId ? { ...item, quantity: Math.max(1, Math.min(item.stock, quantity)) } : item,
    );
    setItems(next);
    saveCart(next);
  }

  function removeItem(productId: string) {
    const next = items.filter((item) => item.productId !== productId);
    setItems(next);
    saveCart(next);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Panier d’achat</h1>

      {items.length === 0 ? (
        <div className="rounded-xl border border-black/10 bg-white p-8 text-center">
          <p className="mb-3 text-black/70">Votre panier est vide.</p>
          <Link href="/catalogue" className="rounded bg-black px-4 py-2 text-sm font-semibold text-white">
            Aller au catalogue
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.productId} className="grid items-center gap-3 rounded-xl border border-black/10 bg-white p-4 md:grid-cols-6">
                <img src={item.image} alt={item.name} className="h-20 w-20 rounded object-cover" />
                <p className="md:col-span-2">{item.name}</p>
                <p>{money(item.price)}</p>
                <input
                  type="number"
                  min={1}
                  max={item.stock}
                  value={item.quantity}
                  onChange={(e) => updateQuantity(item.productId, Number(e.target.value))}
                  className="w-24"
                />
                <button onClick={() => removeItem(item.productId)} className="rounded bg-red-600 px-3 py-2 text-white">
                  Supprimer
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-black/10 bg-white p-5">
            <p className="mb-4 text-xl font-bold">Total: {money(total)}</p>
            {!isAuthenticated && (
              <p className="mb-3 text-sm text-amber-700">
                Connectez-vous ou créez un compte pour continuer la commande.
              </p>
            )}
            <Link
              href={isAuthenticated ? "/paiement" : "/connexion?next=%2Fpaiement"}
              className="rounded bg-pink-600 px-4 py-2 font-semibold text-white"
            >
              {isAuthenticated ? "Valider le panier" : "Se connecter pour commander"}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
