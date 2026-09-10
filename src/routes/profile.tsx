import { createFileRoute } from "@tanstack/react-router";
import { ChevronRight, CreditCard, MapPin, Package, Settings, ShieldCheck } from "lucide-react";
import { CartButton, PhoneShell } from "@/components/PhoneShell";
import { useShop } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your profile — KINETIC" },
      { name: "description", content: "Manage your KINETIC orders, delivery address and payment details." },
      { property: "og:title", content: "Your profile — KINETIC" },
      { property: "og:description", content: "Manage your orders, address and payment details." },
    ],
  }),
  component: Profile,
});

const menu = [
  { label: "My orders", icon: Package },
  { label: "Delivery addresses", icon: MapPin },
  { label: "Payment methods", icon: CreditCard },
  { label: "Security", icon: ShieldCheck },
  { label: "Settings", icon: Settings },
];

function Profile() {
  const { wishlist, count, customer } = useShop();

  return (
    <PhoneShell>
      <header className="flex items-center justify-between px-5 pt-6">
        <h1 className="text-xl font-extrabold tracking-tight">Profile</h1>
        <CartButton />
      </header>

      <section className="px-5 pt-5">
        <div className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent text-lg font-extrabold text-accent-foreground">
            {(customer.name || "Guest").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{customer.name || "Guest shopper"}</p>
            <p className="truncate text-xs text-muted-foreground">{customer.email || "Not signed in"}</p>
          </div>
        </div>
      </section>

      <section className="mt-4 grid grid-cols-3 gap-3 px-5">
        {[
          { label: "In cart", value: count },
          { label: "Wishlist", value: wishlist.length },
          { label: "Following", value: 2 },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-card p-3 text-center shadow-soft">
            <p className="text-lg font-extrabold">{s.value}</p>
            <p className="text-[11px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </section>

      <section className="mt-4 px-5">
        <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
          {menu.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              className="flex w-full items-center gap-3 border-b border-border px-4 py-4 text-left text-sm font-medium last:border-0"
            >
              <Icon className="size-4 text-muted-foreground" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      </section>
    </PhoneShell>
  );
}
