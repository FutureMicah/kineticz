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

/** Creates the order in the database, then returns a permanent order link plus the payment URL. */
export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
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
    const params = new URLSearchParams({
      merchant: MERCHANT,
      reference: row.reference,
      orderId: row.id,
      amount: amount.toFixed(2),
      currency: data.currency,
      name: data.customer.name,
      email: data.customer.email,
      items: data.items.map((i) => `${i.qty}x ${i.name}`).join(", "),
      returnUrl: orderUrl,
      webhookUrl: `${origin}/api/public/payments/webhook`,
    });

    return {
      ok: true as const,
      orderId: row.id,
      reference: row.reference,
      orderUrl,
      payUrl: `${PAY_SITE}/pay?${params.toString()}`,
    };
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
