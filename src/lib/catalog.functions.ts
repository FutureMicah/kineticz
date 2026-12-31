// Public storefront catalogue reads: the shop renders the static list plus
// whatever the admin has published, falling back to the static list when
// the database is empty or unreachable.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getShopProducts = createServerFn({ method: "GET" }).handler(async () => {
  const ops = await import("@/lib/admin/ops.server");
  return ops.publicCatalogOp();
});

export const getShopProduct = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().min(1).max(80) }).parse(data))
  .handler(async ({ data }) => {
    const ops = await import("@/lib/admin/ops.server");
    return ops.publicProductOp(data.id);
  });
