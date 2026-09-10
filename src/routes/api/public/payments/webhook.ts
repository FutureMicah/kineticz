import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const payloadSchema = z.object({
  id: z.string().min(1).max(200).optional(),
  merchantReference: z.string().min(1).max(200).optional(),
  status: z.string().min(1).max(40),
  amount: z.number().optional(),
  currency: z.string().max(8).optional(),
});

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["CHECKOUT_SHARED_SECRET"];
        if (!secret) return new Response("Not configured", { status: 503 });

        const raw = await request.text();
        const given = request.headers.get("x-signature")?.toLowerCase() ?? "";
        const expected = createHmac("sha256", secret).update(raw).digest("hex");
        const a = Buffer.from(given, "utf8");
        const b = Buffer.from(expected, "utf8");
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return new Response("Invalid signature", { status: 401 });
        }

        const parsed = payloadSchema.safeParse(JSON.parse(raw || "{}"));
        if (!parsed.success) return new Response("Invalid payload", { status: 400 });

        console.log("payment webhook verified", {
          reference: parsed.data.merchantReference,
          status: parsed.data.status,
        });

        return Response.json({ received: true });
      },
    },
  },
});
