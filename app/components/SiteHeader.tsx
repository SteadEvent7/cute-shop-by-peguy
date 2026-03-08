"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { csrfFetch } from "@/lib/client-fetch";

function getCartCount() {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem("cart");
    const items = raw ? JSON.parse(raw) : [];
    return items.reduce((acc: number, item: { quantity: number }) => acc + item.quantity, 0);
  } catch {
    return 0;
  }
}

function StoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 8h18l-1.5 11a2 2 0 0 1-2 1.7H6.5a2 2 0 0 1-2-1.7L3 8Z" />
      <path d="M8 8V6a4 4 0 0 1 8 0v2" />
    </svg>
  );
}

function BoxIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3 4 7l8 4 8-4-8-4Z" />
      <path d="M4 7v10l8 4 8-4V7" />
      <path d="M12 11v10" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H7" />
      <circle cx="10" cy="19" r="1.6" />
      <circle cx="17" cy="19" r="1.6" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [user, setUser] = useState<{ firstName: string; role: string } | null>(null);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store", credentials: "include" })
      .then((res) => res.json())
      .then((data) => setUser(data.user || null));

    const refreshCart = () => setCartCount(getCartCount());
    refreshCart();

    window.addEventListener("storage", refreshCart);
    window.addEventListener("cart-updated", refreshCart as EventListener);

    return () => {
      window.removeEventListener("storage", refreshCart);
      window.removeEventListener("cart-updated", refreshCart as EventListener);
    };
  }, [pathname]);

  async function logout() {
    await csrfFetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/connexion";
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#d9bcc4] bg-[#f6e4e8]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold text-[#4a2f35]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-[#7a4d57]">
            <StoreIcon />
          </span>
          <span className="font-display">Cute Shop by Peguy</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium text-[#52353b]">
          <Link href="/catalogue" className="inline-flex items-center gap-1 hover:text-[#8b4f5e]">
            <BoxIcon />
            <span>Catalogue</span>
          </Link>
          <Link href="/panier" className="inline-flex items-center gap-1 hover:text-[#8b4f5e]">
            <CartIcon />
            <span>Panier ({cartCount})</span>
          </Link>
          <Link href="/suivi-commande" className="inline-flex items-center gap-1 hover:text-[#8b4f5e]">
            <PinIcon />
            <span>Suivi</span>
          </Link>
          <Link href="/contact" className="inline-flex items-center gap-1 hover:text-[#8b4f5e]">
            <MailIcon />
            <span>Contact</span>
          </Link>
          {!user ? (
            <>
              <Link href="/connexion" className="hover:text-[#8b4f5e]">Connexion</Link>
              <Link href="/inscription" className="rounded-full bg-[#8b4f5e] px-3 py-1 text-white">Inscription</Link>
            </>
          ) : (
            <>
              {user.role === "ADMIN" ? (
                <Link href="/admin" className="hover:text-[#8b4f5e]">Dashboard</Link>
              ) : (
                <Link href="/profil" className="hover:text-[#8b4f5e]">{user.firstName}</Link>
              )}
              <button onClick={logout} className="rounded-full bg-[#4a2f35] px-3 py-1 text-white">
                Déconnexion
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
