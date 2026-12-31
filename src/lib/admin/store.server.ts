// Admin data layer: one API, two backends.
//
//  * "supabase"  - when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are present.
//  * "local"     - a JSON file under .data/ so the console works in dev with
//                  only the publishable key in .env.
//
// Only server code may import this module (it holds write access).

import { promises as fs } from "node:fs";
import path from "node:path";


export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  category: string;
  gender: string;
  price: number;
  old_price: number | null;
  rating: number;
  reviews: number;
  store: string;
  sizes: string[];
  colors: { name: string; value: string }[];
  description: string;
  image_url: string | null;
  status: string;
  stock: number;
  featured: boolean;
  tags: string[];
  created_at?: string;
  updated_at?: string;
};

export type ImageRow = {
  id: string;
  product_id: string | null;
  mime: string;
  data_url: string;
  alt: string | null;
  position: number;
  created_at: string;
};

export type AdminUserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  password_hash: string;
  role: string;
  created_at: string;
};

export type DiscountRow = {
  code: string;
  percent_off: number | null;
  amount_off: number | null;
  max_uses: number | null;
  used_count: number;
  active: boolean;
  expires_at: string | null;
  created_at?: string;
};

export type SettingsRow = {
  id: number;
  store_name: string;
  contact_email: string | null;
  announcement: string | null;
  free_shipping_amount: number | null;
};

export type OrderRow = {
  id: string;
  ref: string | null;
  email: string | null;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  items: unknown;
  subtotal: number | null;
  shipping: number | null;
  total: number | null;
  payment_status: string | null;
  fulfillment_status: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  admin_note: string | null;
  created_at: string;
};

export type ReceiptRow = {
  id: string;
  label: string;
  note: string | null;
  page_url: string | null;
  page_path: string | null;
  page_title: string | null;
  viewport: string | null;
  order_ref: string | null;
  masked: boolean;
  masked_values: number;
  image_mime: string;
  image_bytes: number;
  image_data_url: string;
  status: string;
  source: string | null;
  captured_at: string;
  created_at: string;
};

type LocalState = {
  products: ProductRow[];
  images: ImageRow[];
  admins: AdminUserRow[];
  discounts: DiscountRow[];
  settings: SettingsRow | null;
  orders: OrderRow[];
  receipts: ReceiptRow[];
};

const LOCAL_DIR = path.join(process.cwd(), ".data");
const LOCAL_FILE = path.join(LOCAL_DIR, "shop-admin.json");
/** Local mode keeps the newest N receipts so the JSON file cannot grow forever. */
const LOCAL_MAX_RECEIPTS = 120;

const EMPTY_STATE: LocalState = {
  products: [],
  images: [],
  admins: [],
  discounts: [],
  settings: null,
  orders: [],
  receipts: [],
};

export function backendMode(): "supabase" | "local" {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  return url && key ? "supabase" : "local";
}

// Fetched on demand: importing the service-role client pulls in supabase-js,
// which needs a WebSocket implementation that older Node runtimes lack. In
// local mode the database backend is never touched, so the client module is
// never loaded either.
async function db() {
  if (backendMode() !== "supabase") throw new Error("Supabase service-role client is not configured");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function readLocal(): Promise<LocalState> {
  try {
    const raw = await fs.readFile(LOCAL_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalState>;
    return { ...EMPTY_STATE, ...parsed };
  } catch {
    return {
      ...EMPTY_STATE,
      products: [],
      images: [],
      admins: [],
      discounts: [],
      orders: [],
      receipts: [],
    };
  }
}

async function writeLocal(state: LocalState) {
  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(state, null, 2), "utf8");
}

/* ------------------------------------------------------------- admin users */

export async function countAdmins(): Promise<number> {
  if (backendMode() === "supabase") {
    const { count, error } = await (await db())
      .from("shop_admin_users")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error(error.message);
    return count ?? 0;
  }
  return (await readLocal()).admins.length;
}

export async function findAdminByEmail(email: string): Promise<AdminUserRow | null> {
  const needle = email.trim().toLowerCase();
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("shop_admin_users")
      .select("*")
      .ilike("email", needle)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as AdminUserRow | null) ?? null;
  }
  const state = await readLocal();
  return state.admins.find((row) => (row.email ?? "").toLowerCase() === needle) ?? null;
}

export async function findAdminById(id: string): Promise<AdminUserRow | null> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("shop_admin_users")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as AdminUserRow | null) ?? null;
  }
  const state = await readLocal();
  return state.admins.find((row) => row.id === id) ?? null;
}

export async function createAdmin(row: Omit<AdminUserRow, "created_at">): Promise<AdminUserRow> {
  const record: AdminUserRow = { ...row, created_at: new Date().toISOString() };
  if (backendMode() === "supabase") {
    const { data, error } = await (await db()).from("shop_admin_users").insert(record).select("*").single();
    if (error) throw new Error(error.message);
    return data as AdminUserRow;
  }
  const state = await readLocal();
  state.admins.push(record);
  await writeLocal(state);
  return record;
}

/* ---------------------------------------------------------------- products */

export async function listProductRows(): Promise<ProductRow[]> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db()).from("products").select("*").order("name");
    if (error) throw new Error(error.message);
    return (data ?? []) as ProductRow[];
  }
  return (await readLocal()).products;
}

export async function getProductRow(id: string): Promise<ProductRow | null> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db()).from("products").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as ProductRow | null) ?? null;
  }
  const state = await readLocal();
  return state.products.find((row) => row.id === id) ?? null;
}

export async function upsertProductRow(row: ProductRow): Promise<ProductRow> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("products")
      .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: "id" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ProductRow;
  }
  const state = await readLocal();
  const index = state.products.findIndex((item) => item.id === row.id);
  if (index >= 0) state.products[index] = row;
  else state.products.push(row);
  await writeLocal(state);
  return row;
}

export async function deleteProductRow(id: string): Promise<void> {
  if (backendMode() === "supabase") {
    const { error } = await (await db()).from("products").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const state = await readLocal();
  state.products = state.products.filter((row) => row.id !== id);
  await writeLocal(state);
}

/* ------------------------------------------------------------------ images */

export async function listImages(): Promise<ImageRow[]> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("product_images")
      .select("id, product_id, mime, alt, position, created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ImageRow[];
  }
  const state = await readLocal();
  return [...state.images].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function getImage(id: string): Promise<ImageRow | null> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("product_images")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as ImageRow | null) ?? null;
  }
  const state = await readLocal();
  return state.images.find((row) => row.id === id) ?? null;
}

export async function insertImage(row: ImageRow): Promise<ImageRow> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db()).from("product_images").insert(row).select("*").single();
    if (error) throw new Error(error.message);
    return data as ImageRow;
  }
  const state = await readLocal();
  state.images.push(row);
  await writeLocal(state);
  return row;
}

export async function deleteImage(id: string): Promise<void> {
  if (backendMode() === "supabase") {
    const { error } = await (await db()).from("product_images").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const state = await readLocal();
  state.images = state.images.filter((row) => row.id !== id);
  await writeLocal(state);
}

/* --------------------------------------------------------------- discounts */

export async function listDiscounts(): Promise<DiscountRow[]> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("discount_codes")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as DiscountRow[];
  }
  return (await readLocal()).discounts;
}

export async function upsertDiscount(row: DiscountRow): Promise<DiscountRow> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("discount_codes")
      .upsert(row, { onConflict: "code" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as DiscountRow;
  }
  const state = await readLocal();
  const index = state.discounts.findIndex((item) => item.code === row.code);
  if (index >= 0) state.discounts[index] = { ...state.discounts[index], ...row };
  else state.discounts.push(row);
  await writeLocal(state);
  return row;
}

export async function deleteDiscount(code: string): Promise<void> {
  if (backendMode() === "supabase") {
    const { error } = await (await db()).from("discount_codes").delete().eq("code", code);
    if (error) throw new Error(error.message);
    return;
  }
  const state = await readLocal();
  state.discounts = state.discounts.filter((row) => row.code !== code);
  await writeLocal(state);
}

/* ---------------------------------------------------------------- settings */

export async function getSettings(): Promise<SettingsRow> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db()).from("store_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw new Error(error.message);
    return (
      (data as SettingsRow | null) ?? {
        id: 1,
        store_name: "KINETIC",
        contact_email: null,
        announcement: null,
        free_shipping_amount: null,
      }
    );
  }
  const state = await readLocal();
  return (
    state.settings ?? {
      id: 1,
      store_name: "KINETIC",
      contact_email: null,
      announcement: null,
      free_shipping_amount: null,
    }
  );
}

export async function saveSettings(row: SettingsRow): Promise<SettingsRow> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("store_settings")
      .upsert({ ...row, id: 1, updated_at: new Date().toISOString() })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as SettingsRow;
  }
  const state = await readLocal();
  state.settings = { ...row, id: 1 };
  await writeLocal(state);
  return state.settings;
}

/* ------------------------------------------------------------------ orders */

export async function listOrders(): Promise<OrderRow[]> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await db())
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as OrderRow[];
  }
  const state = await readLocal();
  return [...state.orders].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function updateOrder(
  id: string,
  patch: {
    fulfillment_status?: string;
    tracking_number?: string | null;
    tracking_url?: string | null;
  },
): Promise<void> {
  if (backendMode() === "supabase") {
    const { error } = await (await db()).from("orders").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const state = await readLocal();
  const index = state.orders.findIndex((row) => row.id === id);
  if (index < 0) throw new Error("Order not found");
  state.orders[index] = { ...state.orders[index]!, ...patch };
  await writeLocal(state);
}

/* ----------------------------------------------------- screenshot receipts */

/**
 * The generated Supabase types only know the tables that existed when they were
 * created, so the receipts table is reached through an untyped view of the same
 * service-role client. The table is created by
 * supabase/migrations/20261231140000_shop_admin.sql.
 */
async function receiptsTable() {
  const client = (await db()) as unknown as {
    from: (table: string) => Record<string, (...args: unknown[]) => unknown>;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return client.from("shop_screenshot_receipts") as any;
}

export async function insertReceipt(row: ReceiptRow): Promise<ReceiptRow> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await receiptsTable())
      .insert(row)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ReceiptRow;
  }
  const state = await readLocal();
  state.receipts = [row, ...(state.receipts ?? [])].slice(0, LOCAL_MAX_RECEIPTS);
  await writeLocal(state);
  return row;
}

/** Metadata only: never pulls the data URL into a list response. */
export async function listReceiptRows(
  limit = 100,
): Promise<Omit<ReceiptRow, "image_data_url">[]> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await receiptsTable())
      .select(
        "id, label, note, page_url, page_path, page_title, viewport, order_ref, masked, masked_values, image_mime, image_bytes, status, source, captured_at, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as Omit<ReceiptRow, "image_data_url">[];
  }
  const state = await readLocal();
  return (state.receipts ?? [])
    .slice()
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, limit)
    .map(({ image_data_url: _pixels, ...rest }) => rest);
}

export async function getReceipt(id: string): Promise<ReceiptRow | null> {
  if (backendMode() === "supabase") {
    const { data, error } = await (await receiptsTable())
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as ReceiptRow | null) ?? null;
  }
  const state = await readLocal();
  return (state.receipts ?? []).find((row) => row.id === id) ?? null;
}

export async function setReceiptStatus(id: string, status: string): Promise<void> {
  if (backendMode() === "supabase") {
    const { error } = await (await receiptsTable()).update({ status }).eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const state = await readLocal();
  const index = (state.receipts ?? []).findIndex((row) => row.id === id);
  if (index < 0) throw new Error("Receipt not found");
  state.receipts[index] = { ...state.receipts[index]!, status };
  await writeLocal(state);
}

export async function deleteReceipt(id: string): Promise<void> {
  if (backendMode() === "supabase") {
    const { error } = await (await receiptsTable()).delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  const state = await readLocal();
  state.receipts = (state.receipts ?? []).filter((row) => row.id !== id);
  await writeLocal(state);
}
