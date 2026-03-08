"use client";

import { useEffect, useState } from "react";
import { money } from "@/lib/utils";
import { csrfFetch } from "@/lib/client-fetch";

type Stats = {
  orderCount: number;
  usersCount: number;
  productsCount: number;
  dailySales: number;
  topProducts: { id: string; name: string; soldCount: number }[];
};

type Category = { id: string; name: string; slug: string };
type Product = {
  id: string;
  name: string;
  description: string;
  price: string;
  stock: number;
  categoryId: string;
  imageUrls: string[];
  isFeatured: boolean;
};
type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: string;
  user: { firstName: string; lastName: string; email: string };
};

export default function AdminPage() {
  const [error, setError] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategory, setNewCategory] = useState("");

  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    categoryId: "",
    imageUrls: "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
    isFeatured: false,
  });

  async function loadAll() {
    const [statsRes, ordersRes, productsRes, categoriesRes] = await Promise.all([
      fetch("/api/admin/stats"),
      fetch("/api/admin/orders"),
      fetch("/api/admin/products"),
      fetch("/api/admin/categories"),
    ]);

    if (!statsRes.ok) {
      setError("Accès admin requis. Connectez-vous avec un compte admin.");
      return;
    }

    const statsData = await statsRes.json();
    const ordersData = await ordersRes.json();
    const productsData = await productsRes.json();
    const categoriesData = await categoriesRes.json();

    setStats(statsData.stats);
    setOrders(ordersData.orders || []);
    setProducts(productsData.products || []);
    setCategories(categoriesData.categories || []);

    if ((categoriesData.categories || []).length > 0 && !form.categoryId) {
      setForm((prev) => ({ ...prev, categoryId: categoriesData.categories[0].id }));
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategory.trim()) return;

    await csrfFetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategory }),
    });

    setNewCategory("");
    loadAll();
  }

  async function createProduct(e: React.FormEvent) {
    e.preventDefault();
    await csrfFetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        imageUrls: form.imageUrls.split(",").map((url) => url.trim()),
      }),
    });

    setForm({
      name: "",
      description: "",
      price: "",
      stock: "",
      categoryId: categories[0]?.id || "",
      imageUrls: "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
      isFeatured: false,
    });
    loadAll();
  }

  async function updateOrderStatus(orderId: string, status: string) {
    await csrfFetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadAll();
  }

  async function deleteProduct(id: string) {
    await csrfFetch(`/api/admin/products/${id}`, { method: "DELETE" });
    loadAll();
  }

  if (error) return <p className="text-red-600">{error}</p>;
  if (!stats) return <p>Chargement dashboard...</p>;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Tableau de bord administrateur</h1>

      <section className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-sm text-black/60">Commandes</p>
          <p className="text-2xl font-bold">{stats.orderCount}</p>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-sm text-black/60">Utilisateurs</p>
          <p className="text-2xl font-bold">{stats.usersCount}</p>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-sm text-black/60">Produits</p>
          <p className="text-2xl font-bold">{stats.productsCount}</p>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-sm text-black/60">Ventes du jour</p>
          <p className="text-2xl font-bold">{money(stats.dailySales)}</p>
        </div>
      </section>

      <section className="rounded-xl border border-black/10 bg-white p-6">
        <h2 className="mb-4 text-xl font-bold">Produits les plus vendus</h2>
        <div className="space-y-2 text-sm">
          {stats.topProducts.map((product) => (
            <p key={product.id}>
              {product.name} — {product.soldCount} ventes
            </p>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={createCategory} className="space-y-3 rounded-xl border border-black/10 bg-white p-6">
          <h2 className="text-xl font-bold">Gérer les catégories</h2>
          <input
            placeholder="Nouvelle catégorie"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            required
          />
          <button className="rounded bg-black px-4 py-2 text-white">Ajouter catégorie</button>
          <div className="text-sm text-black/70">{categories.map((c) => c.name).join(", ")}</div>
        </form>

        <form onSubmit={createProduct} className="space-y-3 rounded-xl border border-black/10 bg-white p-6">
          <h2 className="text-xl font-bold">Ajouter un produit</h2>
          <input placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <textarea
            placeholder="Description"
            className="min-h-24 w-full"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <div className="grid gap-3 md:grid-cols-2">
            <input type="number" placeholder="Prix" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            <input type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
          </div>
          <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            placeholder="URL image (ou plusieurs séparées par virgule)"
            value={form.imageUrls}
            onChange={(e) => setForm({ ...form, imageUrls: e.target.value })}
            required
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            Produit mis en avant
          </label>
          <button className="rounded bg-pink-600 px-4 py-2 text-white">Créer produit</button>
        </form>
      </section>

      <section className="rounded-xl border border-black/10 bg-white p-6">
        <h2 className="mb-4 text-xl font-bold">Gestion des commandes</h2>
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="rounded border border-black/10 p-3 text-sm">
              <p className="font-semibold">{order.orderNumber}</p>
              <p>
                Client: {order.user.firstName} {order.user.lastName} ({order.user.email})
              </p>
              <p>Total: {money(order.total)}</p>
              <p>Paiement: {order.paymentStatus}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span>Statut actuel: {order.status}</span>
                {[
                  "PENDING",
                  "CONFIRMED",
                  "SHIPPED",
                  "DELIVERED",
                  "CANCELLED",
                ].map((status) => (
                  <button
                    key={status}
                    onClick={() => updateOrderStatus(order.id, status)}
                    className="rounded border border-black/20 px-2 py-1"
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-black/10 bg-white p-6">
        <h2 className="mb-4 text-xl font-bold">Gestion des produits</h2>
        <div className="space-y-3">
          {products.map((product) => (
            <div key={product.id} className="flex items-center justify-between rounded border border-black/10 p-3 text-sm">
              <div>
                <p className="font-semibold">{product.name}</p>
                <p>
                  {money(product.price)} — Stock {product.stock}
                </p>
              </div>
              <button onClick={() => deleteProduct(product.id)} className="rounded bg-red-600 px-3 py-2 text-white">
                Supprimer
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
