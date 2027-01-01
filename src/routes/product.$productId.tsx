import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, ChevronLeft, Heart, Minus, Plus, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CartButton, PhoneShell } from "@/components/PhoneShell";
import { getShopProduct } from "@/lib/catalog.functions";
import { money } from "@/lib/products";
import { useShop } from "@/lib/store";

export const Route = createFileRoute("/product/$productId")({
  loader: async ({ params }) => {
    const { product } = await getShopProduct({ data: { id: params.productId } });
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Product unavailable — KINETIC" }, { name: "robots", content: "noindex" }] };
    }
    const { product } = loaderData;
    const title = `${product.name} — ${money(product.price)} | KINETIC`;
    const description = product.description;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: ProductDetail,
});

function ProductDetail() {
  const { product } = Route.useLoaderData();
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const navigate = useNavigate();
  const [size, setSize] = useState(product.sizes[1] ?? product.sizes[0]!);
  const [color, setColor] = useState(product.colors[0]!.name);
  const [qty, setQty] = useState(1);
  const [following, setFollowing] = useState(false);
  const liked = wishlist.includes(product.id);

  return (
    <PhoneShell hideTabs>
      <header className="flex items-center justify-between px-5 pt-6 lg:px-0 lg:pt-2">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => navigate({ to: "/" })}
          className="flex size-11 items-center justify-center rounded-full bg-card shadow-soft"
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="text-sm font-bold">Details</p>
        <CartButton />
      </header>

      <div className="px-5 pt-5 lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start lg:gap-10 lg:px-0">
        <div className="relative overflow-hidden rounded-[28px] bg-muted">
          <img
            src={product.image}
            alt={product.name}
            width={800}
            height={800}
            className="aspect-square w-full object-cover"
          />
          <button
            type="button"
            aria-label={liked ? "Remove from wishlist" : "Save to wishlist"}
            onClick={() => toggleWishlist(product.id)}
            className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-card shadow-soft"
          >
            <Heart className={liked ? "size-5 fill-destructive text-destructive" : "size-5"} />
          </button>
        </div>

        <div className="pt-5 lg:pt-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {product.category}
        </p>
        <h1 className="mt-1 text-xl font-extrabold tracking-tight">{product.name}</h1>
        <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="size-3.5 fill-accent text-accent" />
            <span className="font-semibold text-foreground">{product.rating}</span> ({product.reviews} reviews)
          </span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
            Trusted
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft">
          <div className="flex size-10 items-center justify-center rounded-xl bg-muted text-sm font-extrabold">
            {product.store.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 truncate text-sm font-semibold">
              {product.store} <BadgeCheck className="size-4 text-accent" />
            </p>
            <p className="text-xs text-muted-foreground">Official store</p>
          </div>
          <button
            type="button"
            data-screenshot="screenshot-test"
            onClick={() => {
              setFollowing((f) => !f);
              toast.success(following ? `Unfollowed ${product.store}` : `Following ${product.store}`);
            }}
            className={
              following
                ? "rounded-full bg-muted px-4 py-2 text-xs font-semibold"
                : "rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground"
            }
          >
            {following ? "Following" : "Follow"}
          </button>
        </div>

        <p className="mt-5 text-sm font-bold">Select size</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={
                size === s
                  ? "rounded-2xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
                  : "rounded-2xl bg-card px-4 py-2.5 text-sm font-semibold text-muted-foreground shadow-soft"
              }
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-sm font-bold">Colors</p>
          <p aria-live="polite" className="text-xs font-semibold text-muted-foreground">
            Selected: {color}
          </p>
        </div>
        <div className="mt-2 flex gap-3">
          {product.colors.map((c) => (
            <button
              key={c.name}
              type="button"
              aria-label={c.name}
              aria-pressed={color === c.name}
              onClick={() => setColor(c.name)}
              style={{ backgroundColor: c.value }}
              className={
                color === c.name
                  ? "size-8 rounded-full ring-2 ring-foreground ring-offset-2 ring-offset-background"
                  : "size-8 rounded-full"
              }
            />
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <p className="text-sm font-bold">Quantity</p>
          <div className="flex items-center gap-3 rounded-full bg-card px-3 py-2 shadow-soft">
            <button type="button" aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              <Minus className="size-4" />
            </button>
            <span className="w-6 text-center text-sm font-bold">{qty}</span>
            <button type="button" aria-label="Increase" onClick={() => setQty((q) => Math.min(20, q + 1))}>
              <Plus className="size-4" />
            </button>
          </div>
        </div>

        <p className="mt-5 text-sm font-bold">Description</p>
        <p className="mt-1 pb-4 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
        </div>
      </div>

      <div className="sticky bottom-0 mt-2 flex items-center gap-4 border-t border-border bg-background/95 px-5 py-4 backdrop-blur lg:static lg:mt-8 lg:rounded-3xl lg:border lg:px-5">
        <div>
          <p className="text-xs text-muted-foreground">Total price</p>
          <p className="text-lg font-extrabold">{money(product.price * qty)}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            addToCart({
              productId: product.id,
              name: product.name,
              price: product.price,
              size,
              color,
              qty,
              image: product.image,
            });
            toast.success(`${product.name} added to cart`);
          }}
          className="flex-1 rounded-full bg-accent py-3.5 text-sm font-bold text-accent-foreground"
        >
          Add to Cart
        </button>
      </div>

      <div className="px-5 pb-6 pt-3 text-center">
        <Link to="/cart" className="text-xs font-semibold text-muted-foreground">
          Go to cart
        </Link>
      </div>
    </PhoneShell>
  );
}
