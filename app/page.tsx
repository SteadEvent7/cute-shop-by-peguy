import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/app/components/ProductCard";

export default async function Home() {
  let latestProducts: Array<{
    id: string;
    slug: string;
    name: string;
    price: unknown;
    stock: number;
    imageUrls: unknown;
    category: { name: string };
  }> = [];

  try {
    const featuredProducts = await prisma.product.findMany({
      include: { category: true },
      where: { isFeatured: true },
      take: 8,
      orderBy: { createdAt: "desc" },
    });

    latestProducts =
      featuredProducts.length > 0
        ? featuredProducts
        : await prisma.product.findMany({
            include: { category: true },
            take: 8,
            orderBy: { createdAt: "desc" },
          });
  } catch {
    latestProducts = [];
  }

  return (
    <div className="space-y-12">
      <section className="rounded-3xl border border-[#d9bcc4] bg-[#f4dde2] p-8 md:p-12">
        <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-6">
            <h1 className="font-display text-5xl leading-tight text-[#3b252a] md:text-7xl">
              Cute Shop
              <br />
              <span className="text-4xl md:text-6xl">by Peguy</span>
            </h1>
            <p className="max-w-xl text-3xl leading-tight text-[#3f2a2f] md:text-5xl">
              Cute, chic et
              <br />
              livré jusqu’à toi.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/catalogue" className="rounded-full bg-[#4a2f35] px-5 py-2 font-semibold text-white">
                Explorer la boutique
              </Link>
              <Link href="/inscription" className="rounded-full border border-[#4a2f35] px-5 py-2 font-semibold text-[#4a2f35]">
                Créer un compte
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <article className="overflow-hidden rounded-2xl bg-white/80 shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=800&auto=format&fit=crop"
                alt="Parfums"
                className="h-56 w-full object-cover"
              />
              <p className="px-3 py-2 text-center font-semibold text-[#3a252a]">Parfums</p>
            </article>
            <article className="overflow-hidden rounded-2xl bg-white/80 shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop"
                alt="Mode et lingerie"
                className="h-56 w-full object-cover"
              />
              <p className="px-3 py-2 text-center font-semibold text-[#3a252a]">Mode & Lingerie</p>
            </article>
            <article className="overflow-hidden rounded-2xl bg-white/80 shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?q=80&w=800&auto=format&fit=crop"
                alt="Mèches et perruques"
                className="h-56 w-full object-cover"
              />
              <p className="px-3 py-2 text-center font-semibold text-[#3a252a]">Mèches & Perruques</p>
            </article>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-4xl text-[#3b252a]">Sélection populaire</h2>
          <Link href="/catalogue" className="text-sm font-semibold text-[#8b4f5e]">
            Voir tout
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {latestProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl border border-[#d9bcc4] bg-white/70 p-6 md:grid-cols-3">
        <div>
          <h3 className="font-bold text-[#3a252a]">Livraison rapide</h3>
          <p className="text-sm text-[#6a4a51]">Suivi en temps réel et notifications jusqu’à la livraison.</p>
        </div>
        <div>
          <h3 className="font-bold text-[#3a252a]">Paiement sécurisé</h3>
          <p className="text-sm text-[#6a4a51]">Mobile Money, carte bancaire et paiement à la livraison.</p>
        </div>
        <div>
          <h3 className="font-bold text-[#3a252a]">Support client</h3>
          <p className="text-sm text-[#6a4a51]">Assistance dédiée pour vos achats en ligne.</p>
        </div>
      </section>
    </div>
  );
}
