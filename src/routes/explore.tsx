import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";
import { CartButton, PhoneShell } from "@/components/PhoneShell";
import { ProductCard } from "@/components/ProductCard";
import { categories, products } from "@/lib/products";

export const Route = createFileRoute("/explore")({
  head: () => ({
    meta: [
      { title: "Explore all products — KINETIC" },
      { name: "description", content: "Search and filter every sneaker, tee, bag and accessory at KINETIC." },
      { property: "og:title", content: "Explore all products — KINETIC" },
      { property: "og:description", content: "Search and filter the full KINETIC catalogue." },
    ],
  }),
  component: Explore,
});

function Explore() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const list = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <PhoneShell>
      <header className="flex items-center justify-between px-5 pt-6">
        <h1 className="text-xl font-extrabold tracking-tight">Explore</h1>
        <CartButton />
      </header>

      <div className="px-5 pt-5">
        <div className="flex items-center gap-3 rounded-full bg-card px-4 py-3.5 shadow-soft">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What's on your list?"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto px-5 pt-4 pb-1">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={
              category === c
                ? "shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                : "shrink-0 rounded-full bg-card px-4 py-2 text-xs font-semibold text-muted-foreground shadow-soft"
            }
          >
            {c}
          </button>
        ))}
      </div>

      <p className="px-5 pt-4 text-xs text-muted-foreground">{list.length} results</p>

      <div className="grid grid-cols-2 gap-3 px-5 pt-3">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {list.length === 0 && (
        <p className="px-5 pt-10 text-center text-sm text-muted-foreground">Nothing matched that search.</p>
      )}
    </PhoneShell>
  );
}
