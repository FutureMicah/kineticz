import { Link } from "@tanstack/react-router";
import { Heart, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { money, type Product } from "@/lib/products";
import { useShop } from "@/lib/store";

export function ProductCard({ product }: { product: Product }) {
  const { wishlist, toggleWishlist, addToCart } = useShop();
  const liked = wishlist.includes(product.id);
  const off = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <div className="relative rounded-3xl bg-card p-3 shadow-soft lg:p-4">
      <Link
        to="/product/$productId"
        params={{ productId: product.id }}
        className="block overflow-hidden rounded-2xl bg-muted"
      >
        <img
          src={product.image}
          alt={product.name}
          width={800}
          height={800}
          loading="lazy"
          className="aspect-square w-full object-cover"
        />
      </Link>
      {off > 0 && (
        <span className="absolute left-5 top-5 rounded-full bg-accent px-2 py-1 text-[11px] font-bold text-accent-foreground">
          -{off}%
        </span>
      )}
      <button
        type="button"
        aria-label={liked ? "Remove from wishlist" : "Save to wishlist"}
        onClick={() => toggleWishlist(product.id)}
        className="absolute right-5 top-5 flex size-8 items-center justify-center rounded-full bg-card/90 shadow-soft"
      >
        <Heart className={liked ? "size-4 fill-destructive text-destructive" : "size-4 text-foreground"} />
      </button>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to="/product/$productId"
            params={{ productId: product.id }}
            className="block truncate text-sm font-semibold"
          >
            {product.name}
          </Link>
          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="size-3 fill-accent text-accent" />
            {product.rating} · {product.reviews}
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-sm font-bold">{money(product.price)}</span>
            {product.oldPrice && (
              <span className="text-xs text-muted-foreground line-through">{money(product.oldPrice)}</span>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-label={`Add ${product.name} to cart`}
          onClick={() => {
            addToCart({
              productId: product.id,
              name: product.name,
              price: product.price,
              size: product.sizes[0]!,
              color: product.colors[0]!.name,
              qty: 1,
              image: product.image,
            });
            toast.success(`${product.name} added to cart`);
          }}
          className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}
