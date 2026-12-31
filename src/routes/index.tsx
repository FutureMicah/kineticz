import { createFileRoute, Link } from "@tanstack/react-router";
import { Menu, Search } from "lucide-react";
import { useState } from "react";
import { CartButton, PhoneShell } from "@/components/PhoneShell";
import { ProductCard } from "@/components/ProductCard";
import { getShopProducts } from "@/lib/catalog.functions";
import { categories } from "@/lib/products";

export const Route = createFileRoute("/")({
  loader: async () => getShopProducts(),
  head: () => ({
    meta: [
      { title: "KINETIC — New Arrivals in Sneakers & Streetwear" },
      {
        name: "description",
        content:
          "Browse new arrival sneakers, tees, bags and caps at KINETIC. Fast checkout with secure card payment.",
      },
      { property: "og:title", content: "KINETIC — New Arrivals in Sneakers & Streetwear" },
      {
        property: "og:description",
        content: "Browse new arrival sneakers, tees, bags and caps at KINETIC.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { products } = Route.useLoaderData();
  const [category, setCategory] = useState<string>("All");
  const list = category === "All" ? products : products.filter((p) => p.category === category);

  return (
    <PhoneShell>
      <header className="flex items-center justify-between px-5 pt-6 lg:px-0 lg:pt-2">
        <button
          type="button"
          aria-label="Menu"
          className="flex size-11 items-center justify-center rounded-full bg-card shadow-soft md:hidden"
        >
          <Menu className="size-5" />
        </button>
        <div className="text-center">
          <p className="text-xs text-muted-foreground">Welcome to KINETIC</p>
          <p className="text-sm font-bold tracking-tight">KINETIC</p>
        </div>
        <CartButton />
      </header>

      <div className="px-5 pt-5 lg:px-0">
        <Link
          to="/explore"
            search={{ query: "", category: "All", audience: "Everyone" }}
          className="flex items-center gap-3 rounded-full bg-card px-4 py-3.5 text-sm text-muted-foreground shadow-soft"
        >
          <Search className="size-4" />
          what are you looking for?
        </Link>
      </div>

      <section className="px-5 pt-5 lg:px-0 lg:pt-10">
        <div className="relative overflow-hidden rounded-[28px] bg-accent p-5 text-accent-foreground sm:p-8 lg:p-12">
          <p className="text-xs font-semibold uppercase tracking-widest opacity-70">Limited offer</p>
          <h2 className="mt-2 max-w-[70%] text-xl font-extrabold leading-tight sm:text-3xl lg:max-w-xl lg:text-5xl">
            First purchase, enjoy a special 50% off
          </h2>
          <Link
            to="/explore"
            search={{ query: "", category: "All", audience: "Everyone" }}
            className="mt-4 inline-flex rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Shop now
          </Link>
        </div>
      </section>

      <div className="flex gap-2 overflow-x-auto px-5 pt-5 pb-1 lg:px-0">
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

      <section className="px-5 pt-4 lg:px-0 lg:pt-8">
        <div className="flex items-baseline justify-between">
          <h1 className="text-lg font-extrabold tracking-tight">New Arrival</h1>
          <Link to="/explore" search={{ query: "", category: "All", audience: "Everyone" }} className="text-xs font-semibold text-muted-foreground">
            See all
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-5">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </PhoneShell>
  );
}
