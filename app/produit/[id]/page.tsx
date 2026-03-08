"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/lib/cart";
import { money } from "@/lib/utils";

type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrls: unknown;
  price: string;
  stock: number;
  category: { name: string };
  reviews: { id: string; rating: number; comment: string | null; user: { firstName: string; lastName: string } }[];
};

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [paramId, setParamId] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => setIsAuthenticated(Boolean(data.user)))
      .catch(() => setIsAuthenticated(false));
  }, []);

  useEffect(() => {
    params.then((p) => setParamId(p.id));
  }, [params]);

  useEffect(() => {
    if (!paramId) return;
    fetch(`/api/products/${paramId}`)
      .then((res) => res.json())
      .then((data) => setProduct(data.product || null));
  }, [paramId]);

  const image = useMemo(() => {
    const images = product && Array.isArray(product.imageUrls) ? (product.imageUrls as string[]) : [];
    return images[0] || "https://images.unsplash.com/photo-1441986300917-64674bd600d8";
  }, [product]);

  if (!product) {
    return <p>Chargement du produit...</p>;
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <img src={image} alt={product.name} className="h-[450px] w-full rounded-xl object-cover" />

      <div className="space-y-4">
        <p className="text-sm text-black/60">{product.category.name}</p>
        <h1 className="text-3xl font-bold">{product.name}</h1>
        <p className="text-2xl font-bold text-pink-600">{money(product.price)}</p>
        <p className="text-black/80">{product.description}</p>
        <p className="text-sm">Stock disponible: {product.stock}</p>

        <div className="flex gap-3">
          <input
            type="number"
            min={1}
            max={product.stock}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="w-24"
          />
          <button
            onClick={() => {
              if (!isAuthenticated) {
                const nextPath = `/produit/${product.slug || product.id}`;
                router.push(`/connexion?next=${encodeURIComponent(nextPath)}`);
                return;
              }

              addToCart({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                price: Number(product.price),
                image,
                quantity,
                stock: product.stock,
              });
              setMessage("Produit ajouté au panier");
            }}
            className="rounded bg-black px-4 py-2 font-semibold text-white"
          >
            Ajouter au panier
          </button>
        </div>

        {message && <p className="text-sm text-green-700">{message}</p>}

        <section className="pt-4">
          <h2 className="mb-2 text-xl font-bold">Avis clients</h2>
          <div className="space-y-2">
            {product.reviews.length === 0 && <p className="text-sm text-black/60">Aucun avis pour ce produit.</p>}
            {product.reviews.map((review) => (
              <div key={review.id} className="rounded-lg border border-black/10 bg-white p-3">
                <p className="font-semibold">
                  {review.user.firstName} {review.user.lastName}
                </p>
                <p className="text-sm">Note: {review.rating}/5</p>
                {review.comment && <p className="text-sm text-black/75">{review.comment}</p>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
