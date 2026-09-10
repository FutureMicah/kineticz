import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { PhoneShell } from "@/components/PhoneShell";
import { money } from "@/lib/products";
import { useShop } from "@/lib/store";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your cart — KINETIC" },
      { name: "description", content: "Review your KINETIC items, quantities and order total before checkout." },
      { property: "og:title", content: "Your cart — KINETIC" },
      { property: "og:description", content: "Review your items and total before checkout." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { cart, setQty, removeItem, subtotal, shipping, total } = useShop();
  const navigate = useNavigate();

  return (
    <PhoneShell hideTabs>
      <header className="flex items-center justify-between px-5 pt-6">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => navigate({ to: "/" })}
          className="flex size-11 items-center justify-center rounded-full bg-card shadow-soft"
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="text-sm font-bold">Your cart</p>
        <span className="size-11" />
      </header>

      {cart.length === 0 ? (
        <div className="flex flex-col items-center px-5 pt-24 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-card shadow-soft">
            <ShoppingBag className="size-7 text-muted-foreground" />
          </div>
          <p className="mt-4 text-sm font-semibold">Your cart is empty</p>
          <Link
            to="/explore"
            className="mt-5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3 px-5 pt-5">
            {cart.map((item) => (
              <div key={item.key} className="flex gap-3 rounded-3xl bg-card p-3 shadow-soft">
                <img
                  src={item.image}
                  alt={item.name}
                  width={800}
                  height={800}
                  loading="lazy"
                  className="size-20 rounded-2xl bg-muted object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Size {item.size} · {item.color}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-sm font-bold">{money(item.price * item.qty)}</p>
                    <div className="flex items-center gap-2 rounded-full bg-muted px-2 py-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQty(item.key, item.qty - 1)}
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{item.qty}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQty(item.key, item.qty + 1)}
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <button type="button" aria-label="Remove item" onClick={() => removeItem(item.key)}>
                      <Trash2 className="size-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mx-5 mt-4 rounded-3xl bg-card p-4 text-sm shadow-soft">
            <div className="flex justify-between py-1 text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-semibold text-foreground">{money(subtotal)}</span>
            </div>
            <div className="flex justify-between py-1 text-muted-foreground">
              <span>Shipping</span>
              <span className="font-semibold text-foreground">
                {shipping === 0 ? "Free" : money(shipping)}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-extrabold">
              <span>Total</span>
              <span>{money(total)}</span>
            </div>
          </div>

          <div className="px-5 pb-8 pt-4">
            <Link
              to="/checkout"
              className="block rounded-full bg-accent py-3.5 text-center text-sm font-bold text-accent-foreground"
            >
              Checkout · {money(total)}
            </Link>
          </div>
        </>
      )}
    </PhoneShell>
  );
}
