"use client";

import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/app/components/ProductCard";

type Product = {
  id: string;
  slug: string;
  name: string;
  price: string;
  stock: number;
  imageUrls: unknown;
  category: { name: string; slug: string };
  soldCount: number;
  reviews: { rating: number }[];
};

type Category = { id: string; name: string; slug: string; _count?: { products: number } };

export default function CataloguePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("popular");

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    params.set("sort", sort);
    return params.toString();
  }, [q, category, minPrice, maxPrice, sort]);

  useEffect(() => {
    fetch(`/api/products?${queryString}`)
      .then((res) => res.json())
      .then((data) => setProducts(data.products || []));
  }, [queryString]);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => setCategories(data.categories || []));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Catalogue produits</h1>

      <div className="grid gap-3 rounded-xl border border-black/10 bg-white p-4 md:grid-cols-5">
        <input placeholder="Rechercher un produit" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Toutes catégories</option>
          {categories.map((c) => (
            <option value={c.slug} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input placeholder="Prix min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} type="number" />
        <input placeholder="Prix max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} type="number" />
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="popular">Popularité</option>
          <option value="price-asc">Prix croissant</option>
          <option value="price-desc">Prix décroissant</option>
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {products.length === 0 && (
        <p className="rounded-lg border border-black/10 bg-white p-6 text-center text-black/70">
          Aucun produit trouvé avec ces filtres.
        </p>
      )}
    </div>
  );
}
