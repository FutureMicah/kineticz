// Shared admin types (client-safe: no server-only imports here).

import type { Gender, Product } from "@/lib/products";

export type AdminRole = "admin" | "owner";

export type AdminSessionUser = {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
};

export type AdminStatus = {
  mode: "supabase" | "local";
  hasAdmin: boolean;
  admin: AdminSessionUser | null;
  firstAdminOpen: boolean;
};

export type AdminResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

export type ProductStatus = "active" | "draft" | "hidden";

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  category: Product["category"];
  gender: Gender;
  price: number;
  oldPrice?: number | undefined;
  rating: number;
  reviews: number;
  store: string;
  sizes: string[];
  colors: { name: string; value: string }[];
  description: string;
  imageUrl: string;
  status: ProductStatus;
  stock: number;
  featured: boolean;
  tags: string[];
  isStatic: boolean;
};

export type ProductUpsertInput = {
  id?: string;
  slug?: string | undefined;
  name: string;
  category: Product["category"];
  gender: Gender;
  price: number;
  oldPrice?: number | undefined;
  rating?: number | undefined;
  reviews?: number | undefined;
  store?: string | undefined;
  sizes: string[];
  colors: { name: string; value: string }[];
  description: string;
  imageUrl?: string | undefined;
  status: ProductStatus;
  stock: number;
  featured: boolean;
  tags: string[];
};

export type AdminOrder = {
  id: string;
  ref: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  items: {
    productId: string;
    name: string;
    price: number;
    size: string;
    color: string;
    qty: number;
  }[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentStatus: string;
  fulfillmentStatus: "unfulfilled" | "shipped" | "delivered" | "cancelled";
  trackingNumber: string;
  trackingUrl: string;
  createdAt: string;
};

export type AdminDiscount = {
  code: string;
  percentOff?: number | undefined;
  amountOff?: number | undefined;
  maxUses?: number | undefined;
  usedCount: number;
  active: boolean;
  expiresAt?: string | undefined;
};

export type AdminDiscountInput = {
  code: string;
  percentOff?: number | undefined;
  amountOff?: number | undefined;
  maxUses?: number | undefined;
  active: boolean;
  expiresAt?: string | undefined;
};

export type StoreSettings = {
  storeName: string;
  contactEmail: string;
  announcement: string;
  freeShippingAmount?: number | undefined;
};

export type AdminImage = {
  id: string;
  productId: string;
  mime: string;
  alt: string;
  position: number;
  url: string;
  createdAt: string;
};

export type AdminAuthInput = {
  email: string;
  password: string;
  displayName?: string | undefined;
};

export type OrderUpdateInput = {
  fulfillmentStatus: AdminOrder["fulfillmentStatus"];
  trackingNumber?: string | undefined;
  trackingUrl?: string | undefined;
};

/* ------------------------------------------------------- screenshot receipts */

export type ReceiptStatus = "new" | "reviewed" | "archived";

/** Metadata only. The pixels live behind /api/admin/receipts/$id. */
export type AdminReceipt = {
  id: string;
  label: string;
  note: string;
  pageUrl: string;
  pagePath: string;
  pageTitle: string;
  viewport: string;
  orderRef: string;
  masked: boolean;
  maskedValues: number;
  imageMime: string;
  imageBytes: number;
  capturedAt: string;
  createdAt: string;
  status: ReceiptStatus;
  source: string;
  url: string;
};

export type ReceiptInput = {
  imageDataUrl: string;
  label: string;
  note: string;
  pageUrl: string;
  pagePath: string;
  pageTitle: string;
  viewport: string;
  orderRef: string;
  masked: boolean;
  maskedValues: number;
  source: string;
};
