// Admin server functions. Thin validation shell: all privileged work happens
// inside ops.server.ts, which re-checks the admin cookie on every call.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type {
  AdminDiscount,
  AdminImage,
  AdminOrder,
  AdminProduct,
  AdminReceipt,
  AdminResult,
  AdminStatus,
  ProductUpsertInput,
  StoreSettings,
} from "@/lib/admin/types";

const colorSchema = z.object({ name: z.string().min(1).max(40), value: z.string().min(1).max(80) });

const productSchema = z.object({
  id: z.string().max(80).optional(),
  slug: z.string().max(80).optional(),
  name: z.string().min(2).max(140),
  category: z.enum(["Footwear", "Clothing", "Bags", "Jewelry", "Accessories"]),
  gender: z.enum(["Women", "Men", "Unisex"]),
  price: z.number().min(0).max(10_000_000),
  oldPrice: z.number().min(0).max(10_000_000).optional(),
  rating: z.number().min(0).max(5).optional(),
  reviews: z.number().min(0).max(1_000_000).optional(),
  store: z.string().max(80).optional(),
  sizes: z.array(z.string().max(24)).max(40),
  colors: z.array(colorSchema).max(20),
  description: z.string().max(4000),
  imageUrl: z.string().max(2_000).optional(),
  status: z.enum(["active", "draft", "hidden"]),
  stock: z.number().min(0).max(1_000_000),
  featured: z.boolean(),
  tags: z.array(z.string().max(40)).max(20),
});

export const getAdminStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminStatus> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.getAdminStatusOp();
  },
);

export const signUpAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().email(),
        password: z.string().min(8).max(200),
        displayName: z.string().max(80).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<AdminStatus>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.signUpAdminOp(data);
  });

export const logInAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ email: z.string().email(), password: z.string().min(1).max(200) }).parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<AdminStatus>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.logInAdminOp(data);
  });

export const logOutAdmin = createServerFn({ method: "POST" }).handler(
  async (): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.logOutAdminOp();
  },
);

export const listAdminProducts = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminResult<AdminProduct[]>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.listProductsOp();
  },
);

export const saveAdminProduct = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => productSchema.parse(data) as ProductUpsertInput)
  .handler(async ({ data }): Promise<AdminResult<AdminProduct>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.saveProductOp(data);
  });

export const setAdminProductStatus = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ id: z.string().max(80), status: z.enum(["active", "draft", "hidden"]) }).parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.setProductStatusOp(data);
  });

export const deleteAdminProduct = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ id: z.string().max(80) }).parse(data))
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.deleteProductOp(data);
  });

export const uploadAdminImage = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        productId: z.string().max(80).optional(),
        fileName: z.string().max(200),
        mime: z.string().max(120),
        dataUrl: z.string().max(4_000_000),
        alt: z.string().max(200).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<AdminImage>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.uploadImageOp(data);
  });

export const listAdminImages = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminResult<AdminImage[]>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.listImagesOp();
  },
);

export const deleteAdminImage = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ id: z.string().max(80) }).parse(data))
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.deleteImageOp(data);
  });

export const listAdminOrders = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminResult<AdminOrder[]>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.listOrdersOp();
  },
);

export const updateAdminOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        id: z.string().min(1).max(80),
        fulfillmentStatus: z.enum(["unfulfilled", "shipped", "delivered", "cancelled"]),
        trackingNumber: z.string().max(120).optional(),
        trackingUrl: z.string().max(500).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.updateOrderOp(data);
  });

export const listAdminDiscounts = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminResult<AdminDiscount[]>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.listDiscountsOp();
  },
);

export const saveAdminDiscount = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        code: z.string().min(3).max(40),
        percentOff: z.number().min(1).max(100).optional(),
        amountOff: z.number().min(0).max(10_000_000).optional(),
        maxUses: z.number().min(1).max(1_000_000).optional(),
        active: z.boolean(),
        expiresAt: z.string().max(40).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.saveDiscountOp(data);
  });

export const deleteAdminDiscount = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: z.string().min(1).max(40) }).parse(data))
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.deleteDiscountOp(data);
  });

export const getAdminSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminResult<StoreSettings>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.getSettingsOp();
  },
);

export const saveAdminSettings = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        storeName: z.string().min(1).max(80),
        contactEmail: z.string().max(160),
        announcement: z.string().max(400),
        freeShippingAmount: z.number().min(0).max(10_000_000).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<StoreSettings>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.saveSettingsOp(data);
  });

/* ------------------------------------------------------- screenshot receipts */

const receiptInputSchema = z.object({
  imageDataUrl: z.string().min(64).max(2_600_000),
  label: z.string().max(64),
  note: z.string().max(400),
  pageUrl: z.string().max(600),
  pagePath: z.string().max(200),
  pageTitle: z.string().max(200),
  viewport: z.string().max(40),
  orderRef: z.string().max(120),
  masked: z.boolean(),
  maskedValues: z.number().min(0).max(10_000),
  source: z.string().max(40),
});

/**
 * Public on purpose: guests have no account, so the browser posts a masked
 * capture straight here. The op only accepts a small image data URL and never
 * touches money, orders or products.
 */
export const submitScreenshotReceipt = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => receiptInputSchema.parse(data))
  .handler(async ({ data }): Promise<AdminResult<{ id: string; createdAt: string }>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.submitReceiptOp(data);
  });

export const listAdminReceipts = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ status: z.enum(["new", "reviewed", "archived"]).optional() }).parse(data ?? {}),
  )
  .handler(async ({ data }): Promise<AdminResult<AdminReceipt[]>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.listReceiptsOp(data);
  });

export const setAdminReceiptStatus = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ id: z.string().min(1).max(80), status: z.enum(["new", "reviewed", "archived"]) }).parse(data),
  )
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.setReceiptStatusOp(data);
  });

export const deleteAdminReceipt = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ id: z.string().min(1).max(80) }).parse(data))
  .handler(async ({ data }): Promise<AdminResult<null>> => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.deleteReceiptOp(data);
  });
