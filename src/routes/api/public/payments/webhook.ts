import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const payloadSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["paid", "failed", "cancelled", "pending"]),
  reference: z.string().max(200).optional(),
  providerReference: z.string().max(200).optional(),
});

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        const secret = process.env["CHECKOUT_SHARED_SECRET"];

        // Optional hardening: when a shared secret exists on both sides, the
        // signature must match. Without one the demo payment site can still
        // report results, but only for an order id it was given.
        if (secret) {
          const { createHmac, timingSafeEqual } = await import("node:crypto");
          const given = Buffer.from(request.headers.get("x-signature")?.toLowerCase() ?? "", "utf8");
          const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"), "utf8");
          if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
            return new Response("Invalid signature", { status: 401 });
          }
        }

        let json: unknown;
        try {
          json = JSON.parse(raw || "{}");
        } catch {
          return new Response("Invalid payload", { status: 400 });
        }

        const parsed = payloadSchema.safeParse(json);
        if (!parsed.success) return new Response("Invalid payload", { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin
          .from("orders")
          .update({
            status: parsed.data.status,
            paid_at: parsed.data.status === "paid" ? new Date().toISOString() : null,
            ...(parsed.data.providerReference
              ? { provider_reference: parsed.data.providerReference }
              : {}),
          })
          .eq("id", parsed.data.orderId)
          .eq("status", "pending");

        if (error) {
          console.error("webhook order update failed", error);
          return new Response("Could not update order", { status: 500 });
        }

        return Response.json({ received: true });
      },
    },
  },
});
