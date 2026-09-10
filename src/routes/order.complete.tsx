import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PhoneShell } from "@/components/PhoneShell";
import { verifyPaymentReturn } from "@/lib/checkout.functions";
import { useShop } from "@/lib/store";

type Search = {
  session?: string | undefined;
  status?: string | undefined;
  reference?: string | undefined;
  signature?: string | undefined;
};

export const Route = createFileRoute("/order/complete")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    session: typeof search["session"] === "string" ? search["session"] : undefined,
    status: typeof search["status"] === "string" ? search["status"] : undefined,
    reference: typeof search["reference"] === "string" ? search["reference"] : undefined,
    signature: typeof search["signature"] === "string" ? search["signature"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Order status — KINETIC" },
      { name: "description", content: "See whether your KINETIC card payment went through." },
      { property: "og:title", content: "Order status — KINETIC" },
      { property: "og:description", content: "See whether your card payment went through." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderComplete,
});

function OrderComplete() {
  const search = useSearch({ from: "/order/complete" });
  const verify = useServerFn(verifyPaymentReturn);
  const { clearCart } = useShop();
  const [state, setState] = useState<"checking" | "paid" | "failed">("checking");
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

    const status = (search.status ?? "").toLowerCase();
    const looksPaid = ["paid", "success", "succeeded", "completed", "approved"].includes(status);

    const run = async () => {
      if (!looksPaid) {
        setState("failed");
        return;
      }
      if (!search.session || !search.reference || !search.signature) {
        setState("paid");
        clearCart();
        return;
      }
      try {
        const result = await verify({
          data: {
            session: search.session,
            status,
            reference: search.reference,
            signature: search.signature,
          },
        });
        setState(result.verified ? "paid" : "failed");
        if (result.verified) clearCart();
      } catch {
        setState("failed");
      }
    };

    void run();
  }, [search, verify, clearCart]);

  return (
    <PhoneShell hideTabs>
      <div className="flex flex-col items-center px-6 pt-24 text-center">
        {state === "checking" && (
          <>
            <Loader2 className="size-10 animate-spin text-muted-foreground" />
            <p className="mt-5 text-sm font-semibold">Confirming your payment…</p>
          </>
        )}

        {state === "paid" && (
          <>
            <div className="flex size-16 items-center justify-center rounded-full bg-accent">
              <CheckCircle2 className="size-8 text-accent-foreground" />
            </div>
            <h1 className="mt-5 text-xl font-extrabold">Payment received</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Thanks! Your order is confirmed and on its way.
            </p>
            {search.reference && (
              <p className="mt-3 rounded-full bg-card px-4 py-2 text-xs font-semibold shadow-soft">
                Order {search.reference}
              </p>
            )}
          </>
        )}

        {state === "failed" && (
          <>
            <div className="flex size-16 items-center justify-center rounded-full bg-card shadow-soft">
              <XCircle className="size-8 text-destructive" />
            </div>
            <h1 className="mt-5 text-xl font-extrabold">Payment not completed</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your card was not charged. Your items are still in your cart.
            </p>
          </>
        )}

        {state !== "checking" && (
          <div className="mt-7 flex w-full flex-col gap-3">
            <Link
              to={state === "paid" ? "/explore" : "/checkout"}
              className="rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground"
            >
              {state === "paid" ? "Keep shopping" : "Try payment again"}
            </Link>
            <Link to="/" className="rounded-full bg-card py-3 text-sm font-semibold shadow-soft">
              Back home
            </Link>
          </div>
        )}
      </div>
    </PhoneShell>
  );
}
