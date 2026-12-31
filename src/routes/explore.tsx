import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { CartButton, PhoneShell } from "@/components/PhoneShell";
import { ProductCard } from "@/components/ProductCard";
import { getShopProducts } from "@/lib/catalog.functions";
import { audiences, categories, matchesAudience } from "@/lib/products";

export const Route = createFileRoute("/explore")({
  loader: async () => getShopProducts(),
  validateSearch: (search: Record<string, unknown>) => ({
    query: typeof search["query"] === "string" ? search["query"] : "",
    category: typeof search["category"] === "string" ? search["category"] : "All",
    audience: typeof search["audience"] === "string" ? search["audience"] : "Everyone",
  }),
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
  const { products } = Route.useLoaderData();
  const { query, category, audience } = Route.useSearch();
  const navigate = Route.useNavigate();

  const list = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      matchesAudience(p, audience) &&
      p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <PhoneShell>
      <header className="flex items-center justify-between px-5 pt-6 lg:px-0 lg:pt-2">
        <h1 className="text-xl font-extrabold tracking-tight lg:text-3xl">Explore the collection</h1>
        <CartButton />
      </header>

      <div className="px-5 pt-5 lg:px-0">
        <div className="flex items-center gap-3 rounded-full bg-card px-4 py-3.5 shadow-soft">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => navigate({ search: (prev) => ({ ...prev, query: e.target.value }) })}
            placeholder="What's on your list?"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto px-5 pt-4 pb-1 lg:px-0">
        {audiences.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={audience === option}
            onClick={() => navigate({ search: (prev) => ({ ...prev, audience: option }) })}
            className={
              audience === option
                ? "shrink-0 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground"
                : "shrink-0 rounded-full bg-card px-4 py-2 text-xs font-semibold text-muted-foreground shadow-soft"
            }
          >
            {option}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto px-5 pt-3 pb-1 lg:px-0">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => navigate({ search: (prev) => ({ ...prev, category: c }) })}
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

      <p className="px-5 pt-4 text-xs text-muted-foreground lg:px-0">{list.length} results</p>

      <div className="grid grid-cols-2 gap-3 px-5 pt-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-5 lg:px-0">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {list.length === 0 && (
        <p className="px-5 pt-10 text-center text-sm text-muted-foreground lg:px-0">Nothing matched that search.</p>
      )}
    </PhoneShell>
  );
}
