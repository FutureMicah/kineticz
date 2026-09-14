import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const payloadSchema = z.object({
  sessionId: z.string().max(200).optional(),
  merchantReference: z.string().max(200),
  status: z.string().max(40),
  amount: z.number().optional(),
  currency: z.string().max(8).optional(),
  paymentReference: z.string().max(200).optional(),
  paidAt: z.string().max(60).nullable().optional(),
});

function normalise(status: string) {
  const value = status.toLowerCase();
  if (["paid", "success", "successful", "completed", "approved"].includes(value)) return "paid";
  if (["failed", "failure", "declined", "error"].includes(value)) return "failed";
  if (["cancelled", "canceled"].includes(value)) return "cancelled";
  return "pending";
}

export const Route = createFileRoute("/api/public/payment-callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        const secret = process.env["CHECKOUT_SHARED_SECRET"];
        if (!secret) return new Response("Not configured", { status: 500 });

        const { hmacSha256Hex, safeEqualHex } = await import("@/lib/signing.server");
        const given = request.headers.get("x-signature") ?? "";
        const expected = await hmacSha256Hex(secret, raw);
        if (!safeEqualHex(given, expected)) {
          return new Response("Invalid signature", { status: 401 });
        }

        let json: unknown;
        try {
          json = JSON.parse(raw || "{}");
        } catch {
          return new Response("Invalid payload", { status: 400 });
        }

        const parsed = payloadSchema.safeParse(json);
        if (!parsed.success) return new Response("Invalid payload", { status: 400 });

        const status = normalise(parsed.data.status);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const patch = {
          status,
          paid_at: status === "paid" ? new Date().toISOString() : null,
          ...(parsed.data.paymentReference
            ? { provider_reference: parsed.data.paymentReference }
            : {}),
        };

        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          parsed.data.merchantReference,
        );

        let updated = 0;
        if (isUuid) {
          const byId = await supabaseAdmin
            .from("orders")
            .update(patch)
            .eq("id", parsed.data.merchantReference)
            .select("id");
          if (byId.error) {
            console.error("payment callback update failed", byId.error);
            return new Response("Could not update order", { status: 500 });
          }
          updated = byId.data?.length ?? 0;
        }

        if (updated === 0) {
          // Fall back to our own order reference or the payment-session id.
          for (const column of ["reference", "provider_reference"] as const) {
            const key = column === "provider_reference"
              ? parsed.data.sessionId ?? parsed.data.merchantReference
              : parsed.data.merchantReference;
            if (!key) continue;
            const res = await supabaseAdmin.from("orders").update(patch).eq(column, key).select("id");
            if (res.error) {
              console.error("payment callback update failed", res.error);
              return new Response("Could not update order", { status: 500 });
            }
            updated = res.data?.length ?? 0;
            if (updated > 0) break;
          }
        }

        if (updated === 0) return new Response("Order not found", { status: 404 });


        return new Response("ok");
      },
    },
  },
});
