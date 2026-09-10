import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

const PAYMENT_API = "https://happicard.lovable.app/api/public/checkout/sessions";
const MERCHANT = "KINETIC";

const itemSchema = z.object({
  name: z.string().min(1).max(120),
  price: z.number().nonnegative().max(100000),
  qty: z.number().int().min(1).max(50),
});

const customerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(160),
  phone: z.string().min(5).max(40),
  addressLine: z.string().min(3).max(200),
  city: z.string().min(1).max(80),
  state: z.string().max(80).default(""),
  postalCode: z.string().max(24).default(""),
  country: z.string().min(2).max(80),
  note: z.string().max(400).default(""),
});

const inputSchema = z.object({
  items: z.array(itemSchema).min(1).max(50),
  currency: z.string().length(3).default("USD"),
  amount: z.number().positive().max(1000000),
  customer: customerSchema,
});

function reference() {
  return `KIN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function originOf(request: Request) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost) return `${proto}://${forwardedHost}`;
  return new URL(request.url).origin;
}

export const createPaymentSession = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const secret = process.env["CHECKOUT_SHARED_SECRET"];
    if (!secret) {
      return { ok: false as const, error: "Payment is not configured yet. Missing shared secret." };
    }

    const request = getRequest();
    const origin = originOf(request);
    const merchantReference = reference();

    const body = {
      merchant: MERCHANT,
      merchantReference,
      currency: data.currency,
      amount: Number(data.amount.toFixed(2)),
      returnUrl: `${origin}/order/complete`,
      webhookUrl: `${origin}/api/public/payments/webhook`,
      items: data.items.map((i) => ({ name: i.name, price: Number(i.price.toFixed(2)), qty: i.qty })),
      customer: data.customer,
    };

    const raw = JSON.stringify(body);
    const { createHmac } = await import("node:crypto");
    const signature = createHmac("sha256", secret).update(raw).digest("hex");

    let response: Response;
    try {
      response = await fetch(PAYMENT_API, {
        method: "POST",
        headers: { "content-type": "application/json", "x-signature": signature },
        body: raw,
      });
    } catch (error) {
      console.error("payment session request failed", error);
      return { ok: false as const, error: "Could not reach the payment service. Please try again." };
    }

    if (!response.ok) {
      console.error("payment session rejected", response.status, await response.text().catch(() => ""));
      return { ok: false as const, error: "The payment service rejected this order. Please try again." };
    }

    const result = (await response.json().catch(() => null)) as { id?: string; payUrl?: string } | null;
    if (!result?.payUrl) {
      return { ok: false as const, error: "The payment service did not return a payment link." };
    }

    return { ok: true as const, payUrl: result.payUrl, sessionId: result.id ?? "", merchantReference };
  });

const verifySchema = z.object({
  session: z.string().min(1).max(200),
  status: z.string().min(1).max(40),
  reference: z.string().min(1).max(200),
  signature: z.string().min(16).max(256),
});

export const verifyPaymentReturn = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => verifySchema.parse(data))
  .handler(async ({ data }) => {
    const secret = process.env["CHECKOUT_SHARED_SECRET"];
    if (!secret) return { verified: false as const, status: data.status };

    const { createHmac, timingSafeEqual } = await import("node:crypto");
    const candidates = [
      `${data.session}|${data.status}|${data.reference}`,
      `${data.session}.${data.status}.${data.reference}`,
      `${data.session}:${data.status}:${data.reference}`,
      `session=${data.session}&status=${data.status}&reference=${data.reference}`,
      JSON.stringify({ session: data.session, status: data.status, reference: data.reference }),
    ];

    const given = Buffer.from(data.signature.toLowerCase(), "utf8");
    const verified = candidates.some((payload) => {
      const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"), "utf8");
      return expected.length === given.length && timingSafeEqual(expected, given);
    });

    return { verified, status: data.status };
  });
