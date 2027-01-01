# Portable screenshot tool

`portable-screenshot.ts` is a single-file, copy-paste screenshot capture you can
move into any other React/TS web app. It has one dependency: `html2canvas`.

The Kineticz version (`screenshot.ts` + `screenshot-receipts.ts`) is wired into
Kineticz's own admin server functions. This file is not. It sends the image
through an upload callback **you** provide, or POSTs it to a URL **you** point
it at.

## Move it to another project

1. Copy `src/lib/portable-screenshot.ts` into that project, e.g.
   `src/lib/screenshot.ts`.
2. `bun add html2canvas` (or `npm i html2canvas`).
3. Call it from a button:

```tsx
import { captureAndSend } from "@/lib/screenshot";

<button
  onClick={() =>
    captureAndSend({
      label: "checkout-pay",
      uploadUrl: "https://my-other-app.com/api/screenshots",
      headers: { Authorization: `Bearer ${token}` },
    })
  }
>
  Done
</button>;
```

Or hand it a callback instead of a URL:

```ts
captureAndSend({
  label: "receipt",
  target: "#receipt-card", // element or CSS selector; omit = whole page
  upload: async (shot) => {
    const res = await fetch("/api/screenshots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: shot.image, label: shot.label }),
    });
    return { ok: res.ok };
  },
});
```

Or opt in with attributes, one listener for the whole app:

```tsx
import { bindScreenshotButtons } from "@/lib/screenshot";
useEffect(() => bindScreenshotButtons({ uploadUrl: "/api/screenshots" }), []);

<button data-screenshot="product-card" data-screenshot-target="#product-card">
  Save
</button>;
```

## You still need a receiving endpoint

That module makes and masks the image. Delivery is your backend's job. The other
project needs something like `POST /api/screenshots` that accepts the JSON body,
stores the image, and replies `{ "ok": true }`. Without that endpoint or a
callback, `captureAndSend` returns
`{ ok: false, error: "No upload callback or uploadUrl configured" }` and nothing
is sent. Kineticz has its own receiver (admin-only, `submitScreenshotReceipt`);
another project must build its own.

## What it masks by default

- every filled `input`, `textarea`, `select` (override per field with
  `data-capture="show"`)
- anything tagged `data-sensitive`, `data-private` or `.card-number`, with
  optional `data-mask="***"`
- password inputs and `autocomplete="cc-*"` card fields
- any loose 12-19 digit run in text (stray card numbers)

The DOM is restored in a `finally` block after the render. Pass
`maskFormValues: false` only on a page where nothing sensitive was typed.

## Opt-in only

No blanket click capture. A shot happens when your code calls `captureAndSend`,
or when an element carries `data-screenshot`. `bindScreenshotButtons` returns an
unmount function; don't mount it twice on the same page.
