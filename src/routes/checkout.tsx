import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, Loader2, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { PhoneShell } from "@/components/PhoneShell";
import { createOrder } from "@/lib/checkout.functions";
import { money } from "@/lib/products";
import { useShop, type Customer } from "@/lib/store";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — KINETIC" },
      {
        name: "description",
        content: "Enter your delivery details and pay securely for your KINETIC order.",
      },
      { property: "og:title", content: "Checkout — KINETIC" },
      { property: "og:description", content: "Enter your delivery details and pay securely." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checkout,
});

const fields: { key: keyof Customer; label: string; type?: string; placeholder: string; half?: boolean }[] = [
  { key: "name", label: "Full name", placeholder: "Jordan Miller" },
  { key: "email", label: "Email", type: "email", placeholder: "jordan@example.com" },
  { key: "phone", label: "Phone", type: "tel", placeholder: "+1 (415) 555 0134" },
  { key: "addressLine", label: "Address", placeholder: "1420 Bryant St, Apt 4B" },
  { key: "city", label: "City", placeholder: "San Francisco", half: true },
  { key: "state", label: "State", placeholder: "CA", half: true },
  { key: "postalCode", label: "ZIP code", placeholder: "94103", half: true },
  { key: "country", label: "Country", placeholder: "United States", half: true },
  { key: "note", label: "Delivery note (optional)", placeholder: "Leave at front desk" },
];


const required: (keyof Customer)[] = ["name", "email", "phone", "addressLine", "city", "country"];

function Checkout() {
  const { cart, customer, saveCustomer, rememberOrder, subtotal, shipping, shippingZone, shippingEta, total, ready } = useShop();
  const navigate = useNavigate();
  const startPayment = useServerFn(createOrder);

  const [form, setForm] = useState<Customer>(customer);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready) setForm(customer);
  }, [ready, customer]);

  useEffect(() => {
    if (ready && cart.length === 0) void navigate({ to: "/cart" });
  }, [ready, cart.length, navigate]);

  const set = (key: keyof Customer, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    const missing = required.filter((k) => form[k].trim().length < 2);
    if (missing.length > 0) {
      setError("Please fill in your name, email, phone, address, city and country.");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      setError("That email address does not look right.");
      return;
    }

    const trimmed = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim()]),
    ) as Customer;
    saveCustomer(trimmed);
    setBusy(true);

    try {
      const result = await startPayment({
        data: {
          currency: "USD",
          amount: Number(total.toFixed(2)),
          items: cart.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
          customer: trimmed,
        },
      });

      if (!result.ok) {
        setError(result.error);
        setBusy(false);
        return;
      }

      rememberOrder({
        id: result.orderId,
        reference: result.reference,
        total: Number(total.toFixed(2)),
        itemCount: cart.reduce((n, i) => n + i.qty, 0),
      });

      window.location.href = result.payUrl;
    } catch (err) {
      console.error(err);
      setError("Something went wrong starting the payment. Please try again.");
      setBusy(false);
    }
  };

  if (!ready) {
    return (
      <PhoneShell hideTabs>
        <div aria-live="polite" className="flex min-h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading your saved bag…
        </div>
      </PhoneShell>
    );
  }

  return (
    <PhoneShell hideTabs>
      <header className="flex items-center justify-between px-5 pt-6 lg:px-0 lg:pt-2">
        <Link
          to="/cart"
          aria-label="Back to cart"
          className="flex size-11 items-center justify-center rounded-full bg-card shadow-soft"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <h1 className="text-sm font-bold">Checkout</h1>
        <span className="size-11" />
      </header>

      <form
        onSubmit={handleSubmit}
        className="grid gap-4 px-5 pt-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:items-start lg:gap-6 lg:px-0"
      >
        <div className="rounded-3xl bg-card p-4 shadow-soft lg:p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Delivery details
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            No account needed. This is a guest checkout, your details are saved on this device only.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {fields.map((f) => (
              <label key={f.key} className={f.half ? "col-span-1" : "col-span-2"}>
                <span className="text-[11px] font-semibold text-muted-foreground">{f.label}</span>
                <input
                  value={form[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  type={f.type ?? "text"}
                  placeholder={f.placeholder}
                  autoComplete="on"
                  className="mt-1 w-full rounded-2xl bg-muted px-3.5 py-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-accent"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-card p-4 text-sm shadow-soft lg:sticky lg:top-24 lg:p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Order summary</p>
          <div className="mt-2 space-y-1">
            {cart.map((item) => (
              <div key={item.key} className="flex justify-between text-xs text-muted-foreground">
                <span className="truncate pr-3">
                  {item.qty} × {item.name} ({item.size}, {item.color})
                </span>
                <span className="font-semibold text-foreground">{money(item.price * item.qty)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t border-border pt-3 text-muted-foreground">
            <span>Subtotal</span>
            <span className="font-semibold text-foreground">{money(subtotal)}</span>
          </div>
          <div className="flex items-start justify-between gap-4 py-1 text-muted-foreground">
            <div>
              <p>Shipping</p>
              <p className="mt-1 text-[11px] leading-relaxed">{shippingZone} · {shippingEta}</p>
            </div>
            <span className="shrink-0 font-semibold text-foreground">
              {shipping === 0 ? "Free" : money(shipping)}
            </span>
          </div>
          <div className="mt-2 flex justify-between border-t border-border pt-3 text-base font-extrabold">
            <span>Total</span>
            <span>{money(total)}</span>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-bold text-accent-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
            {busy ? "Redirecting to payment…" : `Pay ${money(total)}`}
          </button>
          <p className="pb-2 pt-3 text-center text-[11px] text-muted-foreground">
            You will be taken to our secure card payment page to finish your order.
          </p>
        </div>
      </form>
    </PhoneShell>
  );
}
