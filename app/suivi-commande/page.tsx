"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { money } from "@/lib/utils";

type Order = {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry: string;
  shippingPhone: string;
  total: string;
  paymentCheckoutUrl?: string | null;
  items: { id: string; quantity: number; unitPrice: string; product: { name: string } }[];
};

export default function SuiviCommandePage() {
  const initialOrderNumber = useMemo(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("order") || "";
  }, []);

  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const loadOrder = useCallback(async (value: string) => {
    setError("");
    setOrder(null);

    const res = await fetch(`/api/orders/${value}`);
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Commande introuvable");
      return;
    }

    setOrder(data.order);
  }, []);

  useEffect(() => {
    if (initialOrderNumber) {
      const timer = setTimeout(() => {
        void loadOrder(initialOrderNumber);
      }, 0);

      return () => clearTimeout(timer);
    }
  }, [initialOrderNumber, loadOrder]);

  async function verifyPayment() {
    if (!orderNumber) return;
    const res = await fetch(`/api/payments/mobile-money/verify/${orderNumber}`);
    const data = await res.json();
    if (res.ok && data.order) {
      setOrder(data.order);
      return;
    }
    setError(data.error || "Vérification impossible");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold">Suivi de commande</h1>

      <form
        className="flex gap-3 rounded-xl border border-black/10 bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault();
          loadOrder(orderNumber);
        }}
      >
        <input
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Numéro de commande (ex: CMD-...)"
          className="flex-1"
          required
        />
        <button className="rounded bg-black px-4 py-2 text-white">Rechercher</button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {order && (
        <div className="space-y-3 rounded-xl border border-black/10 bg-white p-6">
          <p className="text-lg font-bold">Commande #{order.orderNumber}</p>
          <p>Statut: {order.status}</p>
          <p>Notification paiement: {order.paymentStatus}</p>
          <p>Méthode: {order.paymentMethod}</p>
          <p>
            Livraison: {order.shippingAddress}, {order.shippingCity}, {order.shippingCountry} ({order.shippingPhone})
          </p>
          <div className="space-y-1 pt-2 text-sm">
            {order.items.map((item) => (
              <p key={item.id}>
                {item.product.name} x {item.quantity} = {money(Number(item.unitPrice) * item.quantity)}
              </p>
            ))}
          </div>
          <p className="text-xl font-bold">Total: {money(order.total)}</p>
          {order.paymentStatus === "PENDING" && order.paymentCheckoutUrl && (
            <div className="flex gap-2">
              <a href={order.paymentCheckoutUrl} className="rounded bg-pink-600 px-4 py-2 text-sm font-semibold text-white">
                Payer maintenant
              </a>
              <button onClick={verifyPayment} className="rounded border border-black/20 px-4 py-2 text-sm font-semibold">
                Vérifier paiement
              </button>
            </div>
          )}
          <p className="text-sm text-green-700">
            Notifications email et statut de paiement/livraison actifs en mode production.
          </p>
        </div>
      )}
    </div>
  );
}
