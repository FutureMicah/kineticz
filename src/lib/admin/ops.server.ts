// Admin operations. Every export assumes it has already been called from an
// admin server function; mutating calls re-check the session themselves.

import { createHash, randomUUID } from "node:crypto";

import {
  clearAdminCookie,
  getAdminSession,
  issueAdminCookie,
  requireAdmin,
} from "@/lib/admin/api.server";
import { hashPassword, verifyPassword } from "@/lib/admin/session.server";
import {
  backendMode,
  countAdmins,
  createAdmin,
  deleteDiscount,
  deleteImage,
  deleteProductRow,
  deleteReceipt,
  findAdminByEmail,
  findAdminById,
  getProductRow,
  getSettings,
  insertImage,
  insertReceipt,
  listDiscounts,
  listImages,
  listOrders,
  listProductRows,
  listReceiptRows,
  saveSettings,
  setReceiptStatus,
  updateOrder,
  upsertDiscount,
  upsertProductRow,
  type ProductRow,
} from "@/lib/admin/store.server";
import { listAdminProducts, rowToAdminProduct } from "@/lib/catalog.server";
import type {
  AdminDiscount,
  AdminImage,
  AdminOrder,
  AdminProduct,
  AdminReceipt,
  AdminResult,
  AdminStatus,
  ProductUpsertInput,
  ReceiptInput,
  StoreSettings,
} from "@/lib/admin/types";

const MAX_IMAGE_BYTES = 2_500_000;

function fail(error: string): AdminResult<never> {
  return { ok: false, error };
}

function ok<T>(data: T): AdminResult<T> {
  return { ok: true, data };
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || `item-${Date.now().toString(36)}`
  );
}

/* ------------------------------------------------------------------ status */

export async function getAdminStatusOp(): Promise<AdmitStatusSafe> {
  try {
    const total = await countAdmins();
    const { getRequest } = await import("@tanstack/react-start/server");
    const admin = await getAdminSession(getRequest().headers.get("cookie"));
    return {
      mode: backendMode(),
      hasAdmin: total > 0,
      admin,
      firstAdminOpen: total === 0,
    };
  } catch (error) {
    console.error("[admin] status failed:", (error as Error).message);
    return {
      mode: backendMode(),
      hasAdmin: true,
      admin: null,
      firstAdminOpen: false,
      error: "Admin storage is not reachable",
    };
  }
}

type AdmitStatusSafe = AdminStatus & { error?: string };

/* -------------------------------------------------------------------- auth */

export async function signUpAdminOp(input: {
  email: string;
  password: string;
  displayName?: string | undefined;
}): Promise<AdminResult<AdminStatus>> {
  try {
    const total = await countAdmins();
    if (total > 0) return fail("An administrator already exists. Sign in instead.");

    const email = input.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Enter a valid email address");
    if (input.password.length < 8) return fail("Use at least 8 characters for the password");

    const row = await createAdmin({
      id: randomUUID(),
      email,
      display_name: input.displayName?.trim() || "Store owner",
      password_hash: await hashPassword(input.password),
      role: "owner",
    });

    const user = {
      id: row.id,
      email,
      displayName: row.display_name ?? "Store owner",
      role: "owner" as const,
    };
    await issueAdminCookie(user);
    return ok({ mode: backendMode(), hasAdmin: true, admin: user, firstAdminOpen: false });
  } catch (error) {
    return fail((error as Error).message || "Could not create the administrator");
  }
}

export async function logInAdminOp(input: {
  email: string;
  password: string;
}): Promise<AdminResult<AdminStatus>> {
  try {
    const row = await findAdminByEmail(input.email);
    if (!row) return fail("That email is not an administrator");

    const valid = await verifyPassword(input.password, row.password_hash);
    if (!valid) return fail("Wrong password");

    const user = {
      id: row.id,
      email: (row.email ?? "").toLowerCase(),
      displayName: row.display_name ?? "Admin",
      role: row.role === "owner" ? ("owner" as const) : ("admin" as const),
    };
    await issueAdminCookie(user);
    return ok({ mode: backendMode(), hasAdmin: true, admin: user, firstAdminOpen: false });
  } catch (error) {
    return fail((error as Error).message || "Could not sign in");
  }
}

export async function logOutAdminOp(): Promise<AdminResult<null>> {
  await clearAdminCookie();
  return ok(null);
}

/* ---------------------------------------------------------------- products */

export async function listProductsOp(): Promise<AdminResult<AdminProduct[]>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    return ok(await listAdminProducts());
  } catch (error) {
    return fail((error as Error).message || "Could not load products");
  }
}

export async function saveProductOp(input: ProductUpsertInput): Promise<AdminResult<AdminProduct>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");

  try {
    const name = input.name.trim();
    if (name.length < 2) return fail("Give the product a name");
    if (!Number.isFinite(input.price) || input.price < 0) return fail("Price must be zero or more");

    const id = (input.id?.trim() || slugify(name)).toLowerCase();

    // Guard against renaming an id onto a different existing product.
    const existing = await getProductRow(id);
    if (input.id && !existing) {
      const rows = await listProductRows();
      if (rows.some((row) => row.slug === id)) return fail("That product id is already used");
    }

    const row: ProductRow = {
      id,
      slug: input.slug?.trim() || existing?.slug || id,
      name,
      category: input.category,
      gender: input.gender,
      price: Math.round(input.price),
      old_price: input.oldPrice && input.oldPrice > 0 ? Math.round(input.oldPrice) : null,
      rating: Math.min(5, Math.max(0, Number(input.rating ?? existing?.rating ?? 4.5))),
      reviews: Math.max(0, Math.round(input.reviews ?? existing?.reviews ?? 0)),
      store: input.store?.trim() || existing?.store || "KINETIC",
      sizes: input.sizes.filter(Boolean),
      colors: input.colors.filter((color) => color?.name),
      description: input.description.trim(),
      image_url: input.imageUrl?.trim() || existing?.image_url || null,
      status: input.status,
      stock: Math.max(0, Math.round(input.stock ?? 0)),
      featured: Boolean(input.featured),
      tags: input.tags.filter(Boolean),
    };

    const saved = await upsertProductRow(row);
    return ok(rowToAdminProduct(saved));
  } catch (error) {
    return fail((error as Error).message || "Could not save the product");
  }
}

export async function setProductStatusOp(input: {
  id: string;
  status: AdminProduct["status"];
}): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const existing = await getProductRow(input.id);
    if (!existing) return fail("This product has no database record yet. Save it first.");
    await upsertProductRow({ ...existing, status: input.status });
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not update the product");
  }
}

export async function deleteProductOp(input: { id: string }): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const { products: staticProducts } = await import("@/lib/products");
    const isStatic = staticProducts.some((product) => product.id === input.id);
    const existing = await getProductRow(input.id);

    if (isStatic) {
      // A shipped product cannot be removed from the static list at runtime;
      // hide its override instead so the shopfront stops showing it.
      await upsertProductRow({
        ...(existing ?? {
          id: input.id,
          slug: input.id,
          name: input.id,
          category: "Accessories",
          gender: "Unisex",
          price: 0,
          old_price: null,
          rating: 4.5,
          reviews: 0,
          store: "KINETIC",
          sizes: [],
          colors: [],
          description: "",
          image_url: null,
          stock: 0,
          featured: false,
          tags: [],
        }),
        status: "hidden",
      });
      return ok(null);
    }

    await deleteProductRow(input.id);
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not delete the product");
  }
}

/* ------------------------------------------------------------------ images */

export async function uploadImageOp(input: {
  productId?: string | undefined;
  fileName: string;
  mime: string;
  dataUrl: string;
  alt?: string | undefined;
}): Promise<AdminResult<AdminImage>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");

  try {
    if (!input.mime.startsWith("image/")) return fail("Only image files can be uploaded");
    const base64 = input.dataUrl.split(",")[1] ?? "";
    if (!base64) return fail("That file could not be read");
    const bytes = Math.floor((base64.length * 3) / 4);
    if (bytes > MAX_IMAGE_BYTES) return fail("Image is too large. Keep it under 2.5 MB.");

    const id = randomUUID();
    await insertImage({
      id,
      product_id: input.productId?.trim() || null,
      mime: input.mime,
      data_url: input.dataUrl,
      alt: input.alt?.trim() || input.fileName,
      position: 0,
      created_at: new Date().toISOString(),
    });

    return ok({
      id,
      productId: input.productId ?? "",
      mime: input.mime,
      alt: input.alt ?? input.fileName,
      position: 0,
      url: `/api/shop/image/${id}`,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    return fail((error as Error).message || "Could not store the image");
  }
}

export async function listImagesOp(): Promise<AdminResult<AdminImage[]>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const rows = await listImages();
    return ok(
      rows.map((row) => ({
        id: row.id,
        productId: row.product_id ?? "",
        mime: row.mime,
        alt: row.alt ?? "",
        position: row.position,
        url: `/api/shop/image/${row.id}`,
        createdAt: row.created_at,
      })),
    );
  } catch (error) {
    return fail((error as Error).message || "Could not load images");
  }
}

export async function deleteImageOp(input: { id: string }): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    await deleteImage(input.id);
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not delete the image");
  }
}

/* ------------------------------------------------------------------ orders */

function mapOrder(row: Record<string, unknown>): AdminOrder {
  const items = Array.isArray(row["items"]) ? (row["items"] as AdminOrder["items"]) : [];
  const name = String(
    row["customer_name"] ?? (row["customer"] as { name?: string } | null)?.name ?? "",
  );
  return {
    id: String(row["id"]),
    ref: String(row["ref"] ?? row["reference"] ?? row["id"]),
    email: String(row["email"] ?? ""),
    name,
    phone: String(row["phone"] ?? ""),
    address: String(row["address"] ?? ""),
    items,
    subtotal: Number(row["subtotal"] ?? 0),
    shipping: Number(row["shipping"] ?? 0),
    total: Number(row["total"] ?? row["amount"] ?? 0),
    paymentStatus: String(row["payment_status"] ?? row["status"] ?? ""),
    fulfillmentStatus:
      (String(row["fulfillment_status"] ?? "unfulfilled") as AdminOrder["fulfillmentStatus"]) ??
      "unfulfilled",
    trackingNumber: String(row["tracking_number"] ?? ""),
    trackingUrl: String(row["tracking_url"] ?? ""),
    createdAt: String(row["created_at"] ?? new Date().toISOString()),
  };
}

export async function listOrdersOp(): Promise<AdminResult<AdminOrder[]>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const rows = await listOrders();
    return ok(rows.map((row) => mapOrder(row as unknown as Record<string, unknown>)));
  } catch (error) {
    return fail((error as Error).message || "Could not load orders");
  }
}

export async function updateOrderOp(input: {
  id: string;
  fulfillmentStatus: AdminOrder["fulfillmentStatus"];
  trackingNumber?: string | undefined;
  trackingUrl?: string | undefined;
}): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    await updateOrder(input.id, {
      fulfillment_status: input.fulfillmentStatus,
      tracking_number: input.trackingNumber?.trim() || null,
      tracking_url: input.trackingUrl?.trim() || null,
    });
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not update the order");
  }
}

/* --------------------------------------------------------------- discounts */

export async function listDiscountsOp(): Promise<AdminResult<AdminDiscount[]>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const rows = await listDiscounts();
    return ok(
      rows.map((row) => ({
        code: row.code,
        percentOff: row.percent_off ?? undefined,
        amountOff: row.amount_off ?? undefined,
        maxUses: row.max_uses ?? undefined,
        usedCount: row.used_count ?? 0,
        active: row.active,
        expiresAt: row.expires_at ?? undefined,
      })),
    );
  } catch (error) {
    return fail((error as Error).message || "Could not load discount codes");
  }
}

export async function saveDiscountOp(input: {
  code: string;
  percentOff?: number | undefined;
  amountOff?: number | undefined;
  maxUses?: number | undefined;
  active: boolean;
  expiresAt?: string | undefined;
}): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const code = input.code.trim().toUpperCase();
    if (code.length < 3) return fail("Codes need at least 3 characters");
    if (!input.percentOff && !input.amountOff) return fail("Set a percentage or a flat amount off");

    await upsertDiscount({
      code,
      percent_off: input.percentOff ?? null,
      amount_off: input.amountOff ?? null,
      max_uses: input.maxUses ?? null,
      used_count: 0,
      active: input.active,
      expires_at: input.expiresAt?.trim() || null,
    });
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not save the code");
  }
}

export async function deleteDiscountOp(input: { code: string }): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    await deleteDiscount(input.code.trim().toUpperCase());
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not delete the code");
  }
}

/* ---------------------------------------------------------------- settings */

export async function getSettingsOp(): Promise<AdminResult<StoreSettings>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const row = await getSettings();
    return ok({
      storeName: row.store_name,
      contactEmail: row.contact_email ?? "",
      announcement: row.announcement ?? "",
      freeShippingAmount: row.free_shipping_amount ?? undefined,
    });
  } catch (error) {
    return fail((error as Error).message || "Could not load store settings");
  }
}

export async function saveSettingsOp(input: StoreSettings): Promise<AdminResult<StoreSettings>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const row = await saveSettings({
      id: 1,
      store_name: input.storeName.trim() || "KINETIC",
      contact_email: input.contactEmail.trim() || null,
      announcement: input.announcement.trim() || null,
      free_shipping_amount: input.freeShippingAmount ?? null,
    });
    return ok({
      storeName: row.store_name,
      contactEmail: row.contact_email ?? "",
      announcement: row.announcement ?? "",
      freeShippingAmount: row.free_shipping_amount ?? undefined,
    });
  } catch (error) {
    return fail((error as Error).message || "Could not save store settings");
  }
}

/* ------------------------------------------------------------- storefront API */

export async function publicCatalogOp() {
  try {
    return { products: await (await import("@/lib/catalog.server")).listStoreProducts() };
  } catch (error) {
    console.error("[catalog] public read failed:", (error as Error).message);
    const { products } = await import("@/lib/products");
    return { products };
  }
}

export async function publicProductOp(id: string) {
  const { findStoreProduct } = await import("@/lib/catalog.server");
  return { product: await findStoreProduct(id) };
}

export function imageEtag(dataUrl: string) {
  return createHash("sha1").update(dataUrl).digest("hex").slice(0, 16);
}

export async function findAdminOp(id: string) {
  return findAdminById(id);
}

/* ------------------------------------------------------- screenshot receipts */

const MAX_RECEIPT_BYTES = 2_600_000;
const RECEIPT_LIMIT_PER_HOUR = 60;
const RECEIPT_STATUSES = ["new", "reviewed", "archived"] as const;

type ReceiptStatus = (typeof RECEIPT_STATUSES)[number];

/** crude in-process throttle so a looping page cannot flood the admin list */
const recentReceipts: number[] = [];

function withinRateLimit() {
  const now = Date.now();
  while (recentReceipts.length > 0 && now - recentReceipts[0]! > 3_600_000) recentReceipts.shift();
  return recentReceipts.length < RECEIPT_LIMIT_PER_HOUR;
}

function safePath(pageUrl: string) {
  try {
    const url = new URL(pageUrl);
    return `${url.pathname}${url.search}`.slice(0, 200);
  } catch {
    return "";
  }
}

/**
 * Public: a customer's browser posts a masked screenshot here. No session is
 * required (guest checkout has no accounts) but nothing is trusted either: the
 * payload must be a small image data URL and is stored through the same admin
 * store the console reads.
 */
export async function submitReceiptOp(input: ReceiptInput): Promise<AdminResult<{ id: string; createdAt: string }>> {
  try {
    const dataUrl = (input.imageDataUrl ?? "").trim();
    if (!dataUrl.startsWith("data:image/")) return fail("Only image captures are accepted");
    if (dataUrl.length > MAX_RECEIPT_BYTES) return fail("That capture is too large");
    if (!withinRateLimit()) return fail("Too many receipts right now, try again in a bit");

    const match = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(dataUrl);
    if (!match) return fail("Only base64 image captures are accepted");
    const mime = match[1]!.toLowerCase();
    if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) return fail("Unsupported image type");

    const base64 = dataUrl.slice(match[0].length);
    if (!base64) return fail("That capture could not be read");
    const imageBytes = Math.floor((base64.length * 3) / 4);

    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const pageUrl = (input.pageUrl ?? "").slice(0, 600);

    await insertReceipt({
      id,
      label: (input.label ?? "").trim().slice(0, 64) || "capture",
      note: (input.note ?? "").trim().slice(0, 400) || null,
      page_url: pageUrl || null,
      page_path: (input.pagePath ?? "").trim().slice(0, 200) || safePath(pageUrl) || null,
      page_title: (input.pageTitle ?? "").trim().slice(0, 200) || null,
      viewport: (input.viewport ?? "").trim().slice(0, 40) || null,
      order_ref: (input.orderRef ?? "").trim().slice(0, 120) || null,
      masked: input.masked !== false,
      masked_values: Number.isFinite(input.maskedValues) ? Math.max(0, Math.trunc(input.maskedValues)) : 0,
      image_mime: mime,
      image_bytes: imageBytes,
      image_data_url: dataUrl,
      status: "new",
      source: (input.source ?? "").trim().slice(0, 40) || "api",
      captured_at: createdAt,
      created_at: createdAt,
    });

    recentReceipts.push(Date.now());
    return ok({ id, createdAt });
  } catch (error) {
    return fail((error as Error).message || "Could not store the receipt");
  }
}

export async function listReceiptsOp(input?: { status?: string | undefined }): Promise<AdminResult<AdminReceipt[]>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    const rows = await listReceiptRows(150);
    const wanted = input?.status && RECEIPT_STATUSES.includes(input.status as ReceiptStatus) ? input.status : undefined;
    return ok(
      rows
        .filter((row) => (wanted ? row.status === wanted : true))
        .map((row) => ({
          id: row.id,
          label: row.label,
          note: row.note ?? "",
          pageUrl: row.page_url ?? "",
          pagePath: row.page_path ?? "",
          pageTitle: row.page_title ?? "",
          viewport: row.viewport ?? "",
          orderRef: row.order_ref ?? "",
          masked: row.masked,
          maskedValues: row.masked_values,
          imageMime: row.image_mime,
          imageBytes: row.image_bytes,
          capturedAt: row.captured_at,
          createdAt: row.created_at,
          status: (RECEIPT_STATUSES.includes(row.status as ReceiptStatus) ? row.status : "new") as ReceiptStatus,
          source: row.source ?? "",
          url: `/api/admin/receipts/${row.id}`,
        })),
    );
  } catch (error) {
    return fail((error as Error).message || "Could not load receipts");
  }
}

export async function setReceiptStatusOp(input: { id: string; status: string }): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  if (!RECEIPT_STATUSES.includes(input.status as ReceiptStatus)) return fail("Unknown receipt status");
  try {
    await setReceiptStatus(input.id, input.status);
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not update the receipt");
  }
}

export async function deleteReceiptOp(input: { id: string }): Promise<AdminResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return fail("Not signed in");
  try {
    await deleteReceipt(input.id);
    return ok(null);
  } catch (error) {
    return fail((error as Error).message || "Could not delete the receipt");
  }
}
