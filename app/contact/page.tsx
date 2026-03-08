"use client";

import { useState } from "react";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-xl border border-black/10 bg-white p-6">
      <h1 className="text-3xl font-bold">Contact</h1>
      <p className="text-black/70">
        Besoin d’aide pour une commande, un paiement ou une livraison ? Notre équipe vous répond rapidement.
      </p>

      {!sent ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <input placeholder="Nom" required />
          <input placeholder="Email" type="email" required />
          <textarea placeholder="Votre message" className="min-h-32 w-full" required />
          <button className="rounded bg-black px-4 py-2 text-white">Envoyer</button>
        </form>
      ) : (
        <p className="rounded-lg bg-green-50 p-4 text-green-700">Message envoyé. Nous vous contacterons bientôt.</p>
      )}
    </div>
  );
}
