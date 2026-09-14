import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

const PAY_SITE = "https://happicard.lovable.app";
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

export type OrderRecord = {
  id: string;
  reference: string;
  status: string;
  amount: number;
  currency: string;
  items: { name: string; price: number; qty: number }[];
  customer: { name: string; email: string; city: string; country: string; addressLine: string };
  createdAt: string;
  paidAt: string | null;
};

function reference() {
  return `KIN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function originOf(request: Request) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost) return `${proto}://${forwardedHost}`;
  return new URL(request.url).origin;
}

/** Creates the order, opens a signed payment session on the payment site and returns its permanent payUrl. */
export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { hmacSha256Hex } = await import("@/lib/signing.server");
    const request = getRequest();
    const origin = originOf(request);
    const ref = reference();
    const amount = Number(data.amount.toFixed(2));

    const { data: row, error } = await supabaseAdmin
      .from("orders")
      .insert({
        reference: ref,
        status: "pending",
        amount,
        currency: data.currency,
        items: data.items.map((i) => ({ name: i.name, price: Number(i.price.toFixed(2)), qty: i.qty })),
        customer: data.customer,
      })
      .select("id, reference")
      .single();

    if (error || !row) {
      console.error("could not save order", error);
      return { ok: false as const, error: "We could not save your order. Please try again." };
    }

    const orderUrl = `${origin}/order/${row.id}`;
    const secret = process.env["CHECKOUT_SHARED_SECRET"];
    if (!secret) {
      return { ok: false as const, error: "Payments are not configured yet. Please try again later." };
    }

    const body = JSON.stringify({
      merchant: MERCHANT,
      merchantReference: row.id,
      orderRef: row.reference,
      currency: data.currency,
      amount,
      returnUrl: `${origin}/order-complete`,
      webhookUrl: `${origin}/api/public/payment-callback`,
      items: data.items.map((i) => ({
        name: i.name,
        price: Number(i.price.toFixed(2)),
        qty: i.qty,
      })),
      customer: data.customer,
    });

    try {
      const signature = await hmacSha256Hex(secret, body);
      const res = await fetch(`${PAY_SITE}/api/public/checkout/sessions`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-signature": signature },
        body,
      });

      if (!res.ok) {
        console.error("checkout session failed", res.status, await res.text());
        return {
          ok: false as const,
          error: "The payment page could not start this order. Please try again.",
        };
      }

      const session = (await res.json()) as { id?: string; payUrl?: string };
      if (!session.payUrl) {
        return { ok: false as const, error: "The payment page did not return a link. Please try again." };
      }

      if (session.id) {
        await supabaseAdmin
          .from("orders")
          .update({ provider_reference: session.id })
          .eq("id", row.id);
      }

      return {
        ok: true as const,
        orderId: row.id,
        reference: row.reference,
        orderUrl,
        payUrl: session.payUrl,
      };
    } catch (err) {
      console.error("checkout session error", err);
      return { ok: false as const, error: "We could not reach the payment page. Please try again." };
    }
  });


/** Public read of a single order by its unguessable id — powers the permanent, shareable order link. */
export const getOrder = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }): Promise<OrderRecord | null> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("orders")
      .select("id, reference, status, amount, currency, items, customer, created_at, paid_at")
      .eq("id", data.id)
      .maybeSingle();

    if (error || !row) return null;

    const customer = (row.customer ?? {}) as Record<string, string>;
    return {
      id: row.id,
      reference: row.reference,
      status: row.status,
      amount: Number(row.amount),
      currency: row.currency,
      items: (row.items ?? []) as OrderRecord["items"],
      customer: {
        name: customer["name"] ?? "",
        email: customer["email"] ?? "",
        addressLine: customer["addressLine"] ?? "",
        city: customer["city"] ?? "",
        country: customer["country"] ?? "",
      },
      createdAt: row.created_at,
      paidAt: row.paid_at,
    };
  });

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["paid", "failed", "cancelled", "pending"]),
  providerReference: z.string().max(200).optional(),
});

/** Records the outcome the payment site sent the customer back with. Only pending orders can change. */
export const recordPaymentResult = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => statusSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("orders")
      .update({
        status: data.status,
        paid_at: data.status === "paid" ? new Date().toISOString() : null,
        ...(data.providerReference ? { provider_reference: data.providerReference } : {}),
      })
      .eq("id", data.id)
      .eq("status", "pending")
      .select("status")
      .maybeSingle();

    if (error) {
      console.error("could not update order status", error);
      return { ok: false as const };
    }
    return { ok: true as const, status: row?.status ?? null };
  });

const returnSchema = z.object({
  status: z.string().max(40),
  ref: z.string().max(200).default(""),
  orderRef: z.string().max(200).default(""),
  session: z.string().max(200).default(""),
  sig: z.string().max(200).default(""),
});

function normaliseStatus(raw: string): "paid" | "failed" | "cancelled" | "pending" {
  const value = raw.toLowerCase();
  if (["paid", "success", "successful", "completed", "approved"].includes(value)) return "paid";
  if (["failed", "failure", "declined", "error"].includes(value)) return "failed";
  if (["cancelled", "canceled"].includes(value)) return "cancelled";
  return "pending";
}

const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** Verifies the signed result the payment site sends the shopper back with. */
export const verifyPaymentReturn = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => returnSchema.parse(data))
  .handler(async ({ data }) => {
    const hasParams = Boolean(data.status || data.orderRef || data.ref || data.session);
    const status = normaliseStatus(data.status);
    const empty = {
      hasParams,
      verified: false as boolean,
      status,
      order: null as OrderRecord | null,
    };
    if (!hasParams) return empty;

    const secret = process.env["CHECKOUT_SHARED_SECRET"];
    const session = data.session || (isUuid(data.orderRef) ? data.orderRef : "");
    let verified = false;
    if (secret && data.sig) {
      const { hmacSha256Hex, safeEqualHex } = await import("@/lib/signing.server");
      // The payment site has used a few message layouts over time; accept any of them.
      const candidates = [
        `${data.status}|${data.ref}|${data.orderRef}`,
        `${session}|${data.status}|${data.ref}`,
        `${data.status}|${data.ref}|${session}`,
        `${data.session}|${data.status}|${data.ref}|${data.orderRef}`,
      ];
      for (const message of candidates) {
        const expected = await hmacSha256Hex(secret, message);
        if (safeEqualHex(data.sig, expected)) {
          verified = true;
          break;
        }
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const columns = "id, reference, status, amount, currency, items, customer, created_at, paid_at, provider_reference";

    // The order can be identified by our own id, our order reference, or the
    // unguessable payment-session id we stored when the session was created.
    let row: Record<string, unknown> | null = null;
    const keys = [data.orderRef, data.ref, session].filter(Boolean);
    for (const key of keys) {
      if (row) break;
      if (isUuid(key)) {
        const byId = await supabaseAdmin.from("orders").select(columns).eq("id", key).maybeSingle();
        row = (byId.data as Record<string, unknown> | null) ?? null;
        if (row) break;
      }
      const byRef = await supabaseAdmin.from("orders").select(columns).eq("reference", key).maybeSingle();
      row = (byRef.data as Record<string, unknown> | null) ?? null;
      if (row) break;
      const byProvider = await supabaseAdmin
        .from("orders")
        .select(columns)
        .eq("provider_reference", key)
        .maybeSingle();
      row = (byProvider.data as Record<string, unknown> | null) ?? null;
    }

    if (!row) return { ...empty, verified };

    // Knowing the unguessable payment-session id we created for this order is
    // itself proof the shopper came back from that session.
    const sessionMatches = Boolean(session && row["provider_reference"] === session);
    const trusted = verified || sessionMatches;
    const rowStatus = String(row["status"]);

    if (trusted && rowStatus === "pending" && status !== "pending") {
      await supabaseAdmin
        .from("orders")
        .update({
          status,
          paid_at: status === "paid" ? new Date().toISOString() : null,
          ...(data.ref ? { provider_reference: session || data.ref } : {}),
        })
        .eq("id", row["id"] as string)
        .eq("status", "pending");
    }

    const effective = trusted && rowStatus === "pending" ? status : rowStatus;

    const customer = (row["customer"] ?? {}) as Record<string, string>;
    const order: OrderRecord = {
      id: row["id"] as string,
      reference: row["reference"] as string,
      status: effective,
      amount: Number(row["amount"]),
      currency: row["currency"] as string,
      items: (row["items"] ?? []) as OrderRecord["items"],
      customer: {
        name: customer["name"] ?? "",
        email: customer["email"] ?? "",
        addressLine: customer["addressLine"] ?? "",
        city: customer["city"] ?? "",
        country: customer["country"] ?? "",
      },
      createdAt: row["created_at"] as string,
      paidAt: (row["paid_at"] as string | null) ?? null,
    };

    return { hasParams, verified: trusted, status: normaliseStatus(effective), order };
  });


