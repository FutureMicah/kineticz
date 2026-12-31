import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { CartButton, PhoneShell } from "@/components/PhoneShell";
import { ProductCard } from "@/components/ProductCard";
import { getShopProducts } from "@/lib/catalog.functions";
import { useShop } from "@/lib/store";

export const Route = createFileRoute("/wishlist")({
  loader: async () => getShopProducts(),
  head: () => ({
    meta: [
      { title: "Your wishlist — KINETIC" },
      { name: "description", content: "Everything you saved for later at KINETIC." },
      { property: "og:title", content: "Your wishlist — KINETIC" },
      { property: "og:description", content: "Everything you saved for later at KINETIC." },
    ],
  }),
  component: Wishlist,
});

function Wishlist() {
  const { products } = Route.useLoaderData();
  const { wishlist } = useShop();
  const list = products.filter((p) => wishlist.includes(p.id));

  return (
    <PhoneShell>
      <header className="flex items-center justify-between px-5 pt-6">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Wishlist</h1>
          <p className="text-xs text-muted-foreground">{list.length} saved items</p>
        </div>
        <CartButton />
      </header>

      {list.length === 0 ? (
        <div className="flex flex-col items-center px-5 pt-24 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-card shadow-soft">
            <Heart className="size-7 text-muted-foreground" />
          </div>
          <p className="mt-4 text-sm font-semibold">Nothing saved yet</p>
          <p className="mt-1 text-xs text-muted-foreground">Tap the heart on any product to keep it here.</p>
          <Link
            to="/explore"
            search={{ query: "", category: "All", audience: "Everyone" }}
            className="mt-5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground"
          >
            Start browsing
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-5 pt-5">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </PhoneShell>
  );
}
