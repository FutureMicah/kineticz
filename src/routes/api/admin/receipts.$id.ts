import { createFileRoute } from "@tanstack/react-router";

/**
 * Serves one screenshot receipt to a signed-in admin only. Receipts are masked
 * before capture, but they are still customer-sent images, so they are never
 * cached publicly and never served without the admin cookie.
 */
export const Route = createFileRoute("/api/admin/receipts/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { getAdminSession } = await import("@/lib/admin/api.server");
        const session = await getAdminSession(request.headers.get("cookie"));
        if (!session) return new Response("Not signed in", { status: 401 });

        const { getReceipt } = await import("@/lib/admin/store.server");
        const receipt = await getReceipt(params.id);
        if (!receipt?.image_data_url) return new Response("Not found", { status: 404 });

        const dataUrl = receipt.image_data_url;
        const comma = dataUrl.indexOf(",");
        if (comma < 0) return new Response("Not found", { status: 404 });

        const binary = atob(dataUrl.slice(comma + 1));
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);

        return new Response(bytes, {
          status: 200,
          headers: {
            "content-type": receipt.image_mime,
            "cache-control": "private, no-store",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
