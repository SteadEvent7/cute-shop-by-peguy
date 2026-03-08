import Link from "next/link";
import { money } from "@/lib/utils";

type Product = {
  id: string;
  slug: string;
  name: string;
  price: unknown;
  stock: number;
  imageUrls: unknown;
  category?: { name: string };
};

export function ProductCard({ product }: { product: Product }) {
  const images = Array.isArray(product.imageUrls) ? (product.imageUrls as string[]) : [];
  const image = images[0] || "https://images.unsplash.com/photo-1523275335684-37898b6baf30";

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dec3ca] bg-white/85 shadow-sm hover:-translate-y-0.5 hover:shadow-md">
      <img src={image} alt={product.name} className="h-52 w-full object-cover" />
      <div className="space-y-2 p-4">
        <p className="text-xs text-[#8a6872]">{product.category?.name}</p>
        <h3 className="line-clamp-2 text-lg font-semibold text-[#3a252a]">{product.name}</h3>
        <p className="font-bold text-[#8b4f5e]">{money(Number(product.price))}</p>
        <p className="text-xs text-[#8a6872]">Stock: {product.stock}</p>
        <Link
          href={`/produit/${product.slug || product.id}`}
          className="inline-block rounded-full bg-[#4a2f35] px-3 py-2 text-sm font-medium text-white"
        >
          Voir le produit
        </Link>
      </div>
    </div>
  );
}
