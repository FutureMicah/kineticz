import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Copy, Loader2, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PhoneShell } from "@/components/PhoneShell";
import { getOrder, recordPaymentResult } from "@/lib/checkout.functions";
import { money } from "@/lib/products";
import { useShop } from "@/lib/store";

type Search = { status: string | undefined; ref: string | undefined };

export const Route = createFileRoute("/order/$orderId")({
  head: () => ({
    meta: [
      { title: "Your order — KINETIC" },
      { name: "description", content: "Track the status of your KINETIC order and delivery details." },
      { property: "og:title", content: "Your order — KINETIC" },
      { property: "og:description", content: "Track the status of your KINETIC order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): Search => ({
    status: typeof search["status"] === "string" ? search["status"] : undefined,
    ref: typeof search["ref"] === "string" ? search["ref"] : undefined,
  }),
  component: OrderPage,
});

function normalise(status?: string) {
  const value = (status ?? "").toLowerCase();
  if (["paid", "success", "successful", "completed", "approved"].includes(value)) return "paid" as const;
  if (["failed", "failure", "declined", "error"].includes(value)) return "failed" as const;
  if (["cancelled", "canceled"].includes(value)) return "cancelled" as const;
  return null;
}

function OrderPage() {
  const { orderId } = Route.useParams();
  const search = Route.useSearch();
  const fetchOrder = useServerFn(getOrder);
  const report = useServerFn(recordPaymentResult);
  const queryClient = useQueryClient();
  const { clearCart } = useShop();
  const [copied, setCopied] = useState(false);
  const reported = useRef(false);

  const { data, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => fetchOrder({ data: { id: orderId } }),
  });

  const returned = normalise(search.status);

  useEffect(() => {
    if (!returned || reported.current) return;
    reported.current = true;
    void report({ data: { id: orderId, status: returned } }).then(() => {
      void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    });
  }, [returned, orderId, report, queryClient]);

  useEffect(() => {
    if (data?.status === "paid") clearCart();
  }, [data?.status, clearCart]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + `/order/${orderId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (isLoading) {
    return (
      <PhoneShell hideTabs>
        <div className="flex h-[70vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </PhoneShell>
    );
  }

  if (!data) {
    return (
      <PhoneShell hideTabs>
        <div className="px-6 pt-24 text-center">
          <XCircle className="mx-auto size-12 text-destructive" />
          <h1 className="mt-4 text-lg font-extrabold">Order not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This order link is not valid or has been removed.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-bold text-accent-foreground"
          >
            Continue shopping
          </Link>
        </div>
      </PhoneShell>
    );
  }

  const paid = data.status === "paid";
  const pending = data.status === "pending";

  return (
    <PhoneShell hideTabs>
      <div className="px-5 pt-10 text-center">
        {paid ? (
          <CheckCircle2 className="mx-auto size-14 text-accent" />
        ) : pending ? (
          <Clock className="mx-auto size-14 text-muted-foreground" />
        ) : (
          <XCircle className="mx-auto size-14 text-destructive" />
        )}
        <h1 className="mt-4 text-xl font-extrabold">
          {paid ? "Order confirmed" : pending ? "Awaiting payment" : "Payment not completed"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {paid
            ? "Thanks! Your payment came through and we are preparing your order."
            : pending
              ? "We saved your order. It will confirm here as soon as the payment goes through."
              : "Your payment did not go through. Nothing was charged — you can try again."}
        </p>
        <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Order {data.reference}
        </p>
      </div>

      <div className="mt-6 px-5">
        <div className="rounded-3xl bg-card p-4 text-sm shadow-soft">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Items</p>
          <div className="mt-2 space-y-1">
            {data.items.map((item, index) => (
              <div key={`${item.name}-${index}`} className="flex justify-between text-xs text-muted-foreground">
                <span className="truncate pr-3">
                  {item.qty} × {item.name}
                </span>
                <span className="font-semibold text-foreground">{money(item.price * item.qty)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t border-border pt-3 text-base font-extrabold">
            <span>Total</span>
            <span>{money(data.amount)}</span>
          </div>
        </div>

        <div className="mt-4 rounded-3xl bg-card p-4 text-sm shadow-soft">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Delivery to</p>
          <p className="mt-2 font-semibold">{data.customer.name}</p>
          <p className="text-xs text-muted-foreground">{data.customer.email}</p>
          <p className="text-xs text-muted-foreground">
            {data.customer.addressLine}, {data.customer.city}, {data.customer.country}
          </p>
        </div>

        <button
          type="button"
          onClick={copyLink}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-muted py-3 text-sm font-bold"
        >
          <Copy className="size-4" />
          {copied ? "Link copied" : "Copy order link"}
        </button>

        {!paid && (
          <Link
            to="/checkout"
            className="mt-3 flex w-full items-center justify-center rounded-full bg-accent py-3.5 text-sm font-bold text-accent-foreground"
          >
            Try payment again
          </Link>
        )}

        <Link
          to="/"
          className="mb-10 mt-3 flex w-full items-center justify-center rounded-full border border-border py-3.5 text-sm font-bold"
        >
          Continue shopping
        </Link>
      </div>
    </PhoneShell>
  );
}
