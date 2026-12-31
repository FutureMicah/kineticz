import { createFileRoute } from "@tanstack/react-router";

/** Serves one uploaded product image. Shop images are public. */
export const Route = createFileRoute("/api/shop/image/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { getImage } = await import("@/lib/admin/store.server");
        const image = await getImage(params.id);
        if (!image?.data_url) return new Response("Not found", { status: 404 });

        const dataUrl = image.data_url;
        // Cheap validator: byte length + head of the payload, so a re-upload
        // busts the cache without hashing megabytes on every hit.
        const etag = `"${dataUrl.length}-${dataUrl.slice(-24).replace(/[^a-zA-Z0-9]/g, "")}"`;
        if (request.headers.get("if-none-match") === etag) {
          return new Response(null, { status: 304, headers: { etag } });
        }

        const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);

        return new Response(bytes, {
          status: 200,
          headers: {
            "content-type": image.mime,
            "cache-control": "public, max-age=86400",
            etag,
          },
        });
      },
    },
  },
});
