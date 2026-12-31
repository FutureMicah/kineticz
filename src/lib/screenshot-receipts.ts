// Screenshot receipts for the whole shop, opt-in per page or per button.
//
// How a page or a button asks for a capture (no automatic click interception):
//
//   <button data-screenshot="checkout-pay">Pay</button>
//   <button data-screenshot="product" data-screenshot-target="#product-card">Save</button>
//   <button data-screenshot="cart" data-screenshot-note="cart with 3 items">Receipt</button>
//   <div data-no-capture>          -> never rendered into a receipt
//   <input data-capture="show">    -> keeps its value in the receipt (default is masked)
//
// Optional attributes:
//   data-screenshot            label shown in the admin Receipts list (required to opt in)
//   data-screenshot-note       extra line for the admin
//   data-screenshot-order      order reference to file the receipt under
//   data-screenshot-target     CSS selector for the element to capture; "page" = whole page
//   data-screenshot-when       "before" (default) or "after" the click handler runs
//
// The same thing is available in code:
//
//   import { captureAndSendReceipt } from "@/lib/screenshot-receipts";
//   await captureAndSendReceipt({ label: "order-paid", orderRef: order.reference });
//
// Every capture is masked first (see src/lib/screenshot.ts), because a receipt
// must never leak a card number, address or phone number typed by a customer.

import { submitScreenshotReceipt } from "@/lib/admin.functions";
import { captureMaskedScreenshot, describeViewport } from "@/lib/screenshot";

export type ReceiptRequest = {
  /** Short label for the admin list, e.g. "checkout-pay". */
  label?: string;
  note?: string;
  orderRef?: string;
  /** Element to capture. Defaults to the whole page. */
  target?: Element | null;
  /** Where the receipt came from: a button attribute or a direct call. */
  source?: string;
};

export type ReceiptOutcome = { ok: true; id: string } | { ok: false; error: string };

const QUEUE_KEY = "kineticz.pending-receipts.v1";
const MAX_QUEUE = 3;
const MAX_TARGET_LENGTH = 64;

type Payload = {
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

function pagePath() {
  if (typeof window === "undefined") return "";
  return `${window.location.pathname}${window.location.search}`.slice(0, 200);
}

function clip(value: string | undefined | null, max: number) {
  return (value ?? "").trim().slice(0, max);
}

/* ----------------------------------------------------------- pending queue */
// A button that navigates can unload the page before the upload finishes, so
// every payload is also written to sessionStorage and re-sent from the next
// page load. That way a receipt for "Pay" still reaches the admin after the
// customer lands on the payment page.

function readQueue(): Payload[] {
  try {
    const raw = window.sessionStorage.getItem(QUEUE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Payload[]) : [];
    return Array.isArray(parsed) ? parsed.slice(-MAX_QUEUE) : [];
  } catch {
    return [];
  }
}

function writeQueue(items: Payload[]) {
  try {
    if (items.length === 0) window.sessionStorage.removeItem(QUEUE_KEY);
    else window.sessionStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-MAX_QUEUE)));
  } catch {
    /* private mode or quota: the direct upload still runs */
  }
}

function enqueue(payload: Payload) {
  if (typeof window === "undefined") return;
  writeQueue([...readQueue().filter((item) => item.imageDataUrl !== payload.imageDataUrl), payload]);
}

function dequeue(payload: Payload) {
  if (typeof window === "undefined") return;
  writeQueue(readQueue().filter((item) => item.imageDataUrl !== payload.imageDataUrl));
}

async function send(payload: Payload): Promise<ReceiptOutcome> {
  try {
    const result = await submitScreenshotReceipt({
      data: {
        imageDataUrl: payload.imageDataUrl,
        label: payload.label,
        note: payload.note,
        pageUrl: payload.pageUrl,
        pagePath: payload.pagePath,
        pageTitle: payload.pageTitle,
        viewport: payload.viewport,
        orderRef: payload.orderRef,
        masked: payload.masked,
        maskedValues: payload.maskedValues,
        source: payload.source,
      },
    });
    if (!result.ok) return { ok: false, error: result.error };
    dequeue(payload);
    return { ok: true, id: result.data.id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Upload failed" };
  }
}

/** Re-sends any receipt that a navigation interrupted. Safe to call often. */
export async function flushPendingReceipts(): Promise<number> {
  if (typeof window === "undefined") return 0;
  const pending = readQueue();
  if (pending.length === 0) return 0;
  let sent = 0;
  for (const payload of pending) {
    const outcome = await send(payload);
    if (outcome.ok) sent += 1;
  }
  return sent;
}

/* ------------------------------------------------------------- capture API */

export async function captureAndSendReceipt(request: ReceiptRequest = {}): Promise<ReceiptOutcome> {
  if (typeof window === "undefined") return { ok: false, error: "No browser" };

  const label = clip(request.label, MAX_TARGET_LENGTH) || "manual-capture";
  let shot: Awaited<ReturnType<typeof captureMaskedScreenshot>>;
  try {
    shot = await captureMaskedScreenshot({
      target: (request.target as HTMLElement | null) ?? document.body,
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Capture failed" };
  }

  const payload: Payload = {
    imageDataUrl: shot.dataUrl,
    label,
    note: clip(request.note, 400),
    pageUrl: window.location.href.slice(0, 600),
    pagePath: pagePath(),
    pageTitle: document.title.slice(0, 200),
    viewport: describeViewport(),
    orderRef: clip(request.orderRef, 120),
    masked: true,
    maskedValues: shot.maskedValues,
    source: clip(request.source ?? "api", 40),
  };

  enqueue(payload);
  return send(payload);
}

/* --------------------------------------------------------- click triggers */

function resolveTarget(element: HTMLElement) {
  const selector = element.dataset["screenshotTarget"]?.trim();
  if (!selector || selector === "page") return null;
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

/**
 * Mounts one delegated click listener for every `[data-screenshot]` element on
 * the page. Buttons without the attribute are left completely alone.
 */
export function mountScreenshotTriggers(): () => void {
  if (typeof window === "undefined") return () => {};

  const onClick = (event: MouseEvent) => {
    const origin = event.target as Element | null;
    const element = origin?.closest?.("[data-screenshot]") as HTMLElement | null;
    if (!element) return;

    const when = element.dataset["screenshotWhen"] === "after" ? "after" : "before";
    const run = () => {
      void captureAndSendReceipt({
        label: element.dataset["screenshot"] ?? "button",
        note: element.dataset["screenshotNote"] ?? "",
        orderRef: element.dataset["screenshotOrder"] ?? "",
        target: resolveTarget(element),
        source: "attribute",
      }).then((outcome) => {
        if (!outcome.ok) {
          console.warn("[receipts] capture failed:", outcome.error);
        }
      });
    };

    if (when === "after") {
      window.setTimeout(run, 0);
      return;
    }
    run();
  };

  document.addEventListener("click", onClick, true);

  // Recover receipts that the previous page could not finish sending.
  void flushPendingReceipts();

  return () => document.removeEventListener("click", onClick, true);
}
