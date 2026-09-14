import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, ShieldAlert, XCircle } from "lucide-react";
import { useEffect } from "react";
import { PhoneShell } from "@/components/PhoneShell";
import { verifyPaymentReturn } from "@/lib/checkout.functions";
import { money } from "@/lib/products";
import { useShop } from "@/lib/store";

type Search = {
  status: string;
  ref: string;
  orderRef: string;
  session: string;
  sig: string;
};


const str = (value: unknown) => (typeof value === "string" ? value : "");

export const Route = createFileRoute("/order-complete")({
  head: () => ({
    meta: [
      { title: "Payment result — KINETIC" },
      { name: "description", content: "See whether your KINETIC payment went through and review your order." },
      { property: "og:title", content: "Payment result — KINETIC" },
      { property: "og:description", content: "See whether your KINETIC payment went through." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): Search => ({
    status: str(search["status"]),
    ref: str(search["ref"]) || str(search["reference"]),
    orderRef: str(search["orderRef"]) || str(search["merchantReference"]),
    session: str(search["session"]) || str(search["sessionId"]),
    sig: str(search["sig"]) || str(search["signature"]),
  }),
  component: OrderComplete,
});

function OrderComplete() {
  const search = Route.useSearch();
  const verify = useServerFn(verifyPaymentReturn);
  const { clearCart } = useShop();

  const { data, isLoading } = useQuery({
    queryKey: ["payment-return", search.status, search.ref, search.orderRef, search.session, search.sig],
    queryFn: () => verify({ data: search }),
  });


  useEffect(() => {
    if (data?.verified && data.status === "paid") clearCart();
  }, [data?.verified, data?.status, clearCart]);

  if (isLoading) {
    return (
      <PhoneShell hideTabs>
        <div className="flex h-[70vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </PhoneShell>
    );
  }

  const hasParams = data?.hasParams ?? false;
  const verified = data?.verified ?? false;
  const status = data?.status ?? "pending";
  const order = data?.order ?? null;
  const paid = status === "paid";
  const unconfirmed = hasParams && !verified && !order;

  return (
    <PhoneShell hideTabs>
      <div className="px-5 pt-12 text-center">
        {!hasParams ? (
          <Clock className="mx-auto size-14 text-muted-foreground" />
        ) : unconfirmed ? (
          <ShieldAlert className="mx-auto size-14 text-destructive" />
        ) : paid ? (
          <CheckCircle2 className="mx-auto size-14 text-accent" />
        ) : status === "pending" ? (
          <Clock className="mx-auto size-14 text-muted-foreground" />
        ) : (
          <XCircle className="mx-auto size-14 text-destructive" />
        )}

        <h1 className="mt-4 text-xl font-extrabold">
          {!hasParams
            ? "Nothing to confirm here"
            : unconfirmed
              ? "We could not find this order"
              : paid
                ? "Payment successful"
                : status === "pending"
                  ? "Awaiting payment"
                  : "Payment not completed"}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          {!hasParams
            ? "This page shows your payment result after you come back from the payment page."
            : unconfirmed
              ? "This confirmation link is incomplete. If you paid, your order still updates automatically — open it from your order link."
              : paid
                ? "Thanks! Your payment came through and we are preparing your order."
                : status === "pending"
                  ? "Your order is saved and will confirm here as soon as the payment clears."
                  : "Your payment did not go through. Nothing was charged — you can try again."}
        </p>

        {order && (
          <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Order {order.reference} · {money(order.amount)}
          </p>
        )}
      </div>

      <div className="mt-8 px-5">
        {order && (
          <Link
            to="/order/$orderId"
            params={{ orderId: order.id }}
            search={{ status: undefined, ref: undefined }}
            className="flex w-full items-center justify-center rounded-full bg-accent py-3.5 text-sm font-bold text-accent-foreground"
          >
            View your order
          </Link>
        )}

        {order && !paid && (
          <Link
            to="/checkout"
            className="mt-3 flex w-full items-center justify-center rounded-full bg-muted py-3.5 text-sm font-bold"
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
