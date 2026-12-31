import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, MapPin, Package, ShieldCheck } from "lucide-react";
import { CartButton, PhoneShell } from "@/components/PhoneShell";
import { money } from "@/lib/products";
import { useShop } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your orders — KINETIC" },
      {
        name: "description",
        content: "See your past KINETIC orders and saved delivery address. No account needed.",
      },
      { property: "og:title", content: "Your orders — KINETIC" },
      { property: "og:description", content: "Your past orders and delivery address. No account needed." },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { wishlist, count, customer, orders, ready } = useShop();

  const hasAddress = Boolean(customer.addressLine || customer.city);

  return (
    <PhoneShell>
      <header className="flex items-center justify-between px-5 pt-6">
        <h1 className="text-xl font-extrabold tracking-tight">You</h1>
        <CartButton />
      </header>

      <section className="px-5 pt-5">
        <div className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent text-lg font-extrabold text-accent-foreground">
            {(customer.name || "G").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{customer.name || "Guest shopper"}</p>
            <p className="truncate text-xs text-muted-foreground">
              Guest checkout · no account needed
            </p>
          </div>
        </div>
      </section>

      <section className="mt-4 grid grid-cols-2 gap-3 px-5">
        <div className="rounded-2xl bg-card p-3 text-center shadow-soft">
          <p className="text-lg font-extrabold">{count}</p>
          <p className="text-[11px] text-muted-foreground">In cart</p>
        </div>
        <div className="rounded-2xl bg-card p-3 text-center shadow-soft">
          <p className="text-lg font-extrabold">{wishlist.length}</p>
          <p className="text-[11px] text-muted-foreground">Wishlist</p>
        </div>
      </section>

      <section className="mt-4 px-5">
        <div className="rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 text-muted-foreground" />
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Delivery address
            </p>
          </div>
          {hasAddress ? (
            <div className="mt-2 text-sm">
              <p className="font-semibold">{customer.name}</p>
              <p className="text-xs text-muted-foreground">
                {[customer.addressLine, customer.city, customer.state, customer.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              No address saved yet. You will enter it at checkout.
            </p>
          )}
          <Link
            to="/checkout"
            className="mt-3 inline-flex items-center gap-1 rounded-full bg-muted px-4 py-2 text-xs font-bold"
          >
            {hasAddress ? "Change at checkout" : "Go to checkout"}
            <ChevronRight className="size-3.5" />
          </Link>
        </div>
      </section>

      <section className="mt-4 px-5">
        <div className="flex items-center gap-2 px-1 pb-2">
          <Package className="size-4 text-muted-foreground" />
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Your orders</p>
        </div>
        <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
          {!ready ? (
            <p className="px-4 py-4 text-xs text-muted-foreground">Loading…</p>
          ) : orders.length === 0 ? (
            <p className="px-4 py-4 text-xs text-muted-foreground">
              No orders on this device yet. Orders you place show up here automatically.
            </p>
          ) : (
            orders.map((order) => (
              <Link
                key={order.id}
                to="/order/$orderId"
                params={{ orderId: order.id }}
                search={{ status: undefined, ref: undefined }}
                className="flex items-center gap-3 border-b border-border px-4 py-4 text-left text-sm last:border-0"
              >
                <span className="flex-1 min-w-0">
                  <span className="block truncate font-semibold">{order.reference}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {order.itemCount} item{order.itemCount === 1 ? "" : "s"} ·{" "}
                    {new Date(order.placedAt).toLocaleDateString()}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-bold">{money(order.total)}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))
          )}
        </div>
      </section>

      <section className="mb-10 mt-4 px-5">
        <div className="flex items-start gap-2 rounded-2xl bg-muted p-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            KINETIC is a guest store. There is nothing to sign up for, no password to remember. Your
            cart, address and order history live on this device only.
          </p>
        </div>
      </section>
    </PhoneShell>
  );
}
