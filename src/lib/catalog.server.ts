// The shop catalogue: a static base list (src/lib/products.ts) with an
// optional database overlay managed from /admin.
//
// A row in `products` with the same id as a static product overrides it
// (edit, hide, re-price). A row with a new id adds a product. When the
// database is empty or unreachable the shop renders exactly the static
// catalogue it shipped with, so the storefront cannot break on a missing
// migration.

import { products as staticProducts, type Product } from "@/lib/products";
import type { AdminProduct, ProductStatus } from "@/lib/admin/types";
import { listProductRows, type ProductRow } from "@/lib/admin/store.server";

function staticImage(id: string) {
  return staticProducts.find((product) => product.id === id)?.image ?? "";
}

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category as Product["category"],
    gender: row.gender as Product["gender"],
    price: Number(row.price),
    oldPrice: row.old_price === null ? undefined : Number(row.old_price),
    rating: Number(row.rating),
    reviews: String(row.reviews),
    store: row.store,
    sizes: row.sizes ?? [],
    colors: row.colors ?? [],
    description: row.description,
    image: row.image_url?.trim() ? row.image_url : staticImage(row.id),
  };
}

function staticAsAdmin(product: Product): AdminProduct {
  return {
    id: product.id,
    slug: product.id,
    name: product.name,
    category: product.category,
    gender: product.gender,
    price: product.price,
    oldPrice: product.oldPrice,
    rating: product.rating,
    reviews: Number(product.reviews) || 0,
    store: product.store,
    sizes: product.sizes,
    colors: product.colors,
    description: product.description,
    imageUrl: product.image,
    status: "active",
    stock: 0,
    featured: false,
    tags: [],
    isStatic: true,
  };
}

export function rowToAdminProduct(row: ProductRow): AdminProduct {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category as Product["category"],
    gender: row.gender as Product["gender"],
    price: Number(row.price),
    oldPrice: row.old_price === null ? undefined : Number(row.old_price),
    rating: Number(row.rating),
    reviews: row.reviews,
    store: row.store,
    sizes: row.sizes ?? [],
    colors: row.colors ?? [],
    description: row.description,
    imageUrl: row.image_url?.trim() ? row.image_url : staticImage(row.id),
    status: (row.status as ProductStatus) ?? "active",
    stock: row.stock ?? 0,
    featured: Boolean(row.featured),
    tags: row.tags ?? [],
    isStatic: staticProducts.some((product) => product.id === row.id),
  };
}

async function safeRows(): Promise<ProductRow[]> {
  try {
    return await listProductRows();
  } catch (error) {
    console.error("[catalog] falling back to the static catalogue:", (error as Error).message);
    return [];
  }
}

/** Every product the admin console can manage: static base + database rows. */
export async function listAdminProducts(): Promise<AdminProduct[]> {
  const rows = await safeRows();
  const overrides = new Map(rows.map((row) => [row.id, row]));

  const merged = staticProducts.map((product) => {
    const row = overrides.get(product.id);
    if (!row) return staticAsAdmin(product);
    overrides.delete(product.id);
    return rowToAdminProduct(row);
  });

  for (const row of overrides.values()) merged.push(rowToAdminProduct(row));

  return merged.sort((a, b) => a.name.localeCompare(b.name));
}

/** The public shopfront catalogue: active products only. */
export async function listStoreProducts(): Promise<Product[]> {
  const rows = await safeRows();
  const overrides = new Map(rows.map((row) => [row.id, row]));

  const live: Product[] = [];
  for (const product of staticProducts) {
    const row = overrides.get(product.id);
    if (!row) {
      live.push(product);
      continue;
    }
    overrides.delete(product.id);
    if (row.status === "active") live.push(rowToProduct(row));
  }

  for (const row of overrides.values()) {
    if (row.status === "active") live.push(rowToProduct(row));
  }

  return live;
}

export async function findStoreProduct(id: string): Promise<Product | null> {
  const row = (await safeRows()).find((item) => item.id === id);
  if (!row) {
    const found = staticProducts.find((product) => product.id === id) ?? null;
    return found;
  }
  if (row.status !== "active") return null;
  return rowToProduct(row);
}

export function getStaticProduct(id: string): Product | null {
  return staticProducts.find((product) => product.id === id) ?? null;
}
