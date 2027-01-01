// PORTABLE SCREENSHOT TOOL - copy this one file into any React/TS web app.
//
// Dependencies: html2canvas only.  bun add html2canvas   (or: npm i html2canvas)
// Nothing else in this file imports from Kineticz, from a router, from an admin
// module or from a server function. It runs entirely in the browser.
//
// WHAT IT DOES
//   1. Reads the DOM (whole page or one element) with html2canvas.
//   2. Before rendering: masks every filled input/textarea/select, blanks
//      anything tagged data-sensitive / data-private, and redacts any 12-19
//      digit run (card numbers).
//   3. Restores the page exactly as it was, in a finally block.
//   4. Hands the image to YOUR upload callback or YOUR upload URL.
//
// WHAT IT DOES NOT DO (important)
//   - It does not ship a backend. To land the image in an admin console you
//     need a receiving endpoint in the OTHER project: something like
//     POST /api/screenshots that stores the image and returns { ok: true }.
//     Kineticz has one (src/lib/admin.functions.ts -> submitScreenshotReceipt,
//     admin only). Another project must build its own. Until then, pass an
//     `upload` callback that does whatever that project already supports
//     (Supabase storage, your own API, a webhook).
//   - It does not intercept clicks globally. A capture only happens when you
//     call captureAndSend yourself, or when an element explicitly opts in with
//     data-screenshot="some-label".
//
// ---------------------------------------------------------------- usage: React
//
//   import { captureAndSend } from "./portable-screenshot";
//
//   <button
//     onClick={() =>
//       captureAndSend({
//         label: "checkout-pay",
//         uploadUrl: "https://your-other-project.com/api/screenshots",
//         headers: { Authorization: `Bearer ${token}` },
//       })
//     }
//   >
//     Done
//   </button>
//
// ------------------------------------------------- usage: upload callback instead
//
//   captureAndSend({
//     label: "receipt",
//     target: "#receipt-card",          // element or CSS selector; omit = page
//     upload: async (shot) => {
//       // shot.image is a data URL, e.g. "data:image/jpeg;base64,..."
//       const res = await myOwnApi.save({ image: shot.image, label: shot.label });
//       return { ok: res.ok };
//     },
//   });
//
// ----------------------------------------- usage: opt-in buttons via attributes
//
//   <button data-screenshot="product-card" data-screenshot-target="#product-card">
//     Save
//   </button>
//
//   // once, at app start (App.tsx / layout):
//   import { bindScreenshotButtons } from "./portable-screenshot";
//   bindScreenshotButtons({ uploadUrl: "/api/screenshots" });
//
//   Attributes:
//     data-screenshot            label (required to opt in)
//     data-screenshot-target     CSS selector; "page" or omitted = whole page
//     data-screenshot-note       free text stored with the shot
//     data-screenshot-when       "before" (default) or "after" the click handler
//
//   Escape hatches in the DOM:
//     data-no-capture            element never rendered into a shot
//     data-capture="show"        this field keeps its typed value (default masks)
//     data-mask="***"            custom mask text for a tagged element
//
// Privacy defaults are the safe way round: everything typed is masked unless
// the page explicitly says otherwise. Do not flip maskFormValues off on a page
// where a customer has typed a card, address or phone number.

import html2canvas from "html2canvas-pro";

/* ------------------------------------------------------------------- types */

export type ScreenshotPayload = {
  /** The image as a data URL ("data:image/jpeg;base64,..."). */
  image: string;
  /** What triggered this, e.g. "checkout-pay". */
  label: string;
  note: string;
  pageUrl: string;
  pagePath: string;
  pageTitle: string;
  viewport: string;
  /** How many values were hidden before the render. */
  maskedValues: number;
  createdAt: string;
  /** Anything else you want the receiver to see. Strings only. */
  meta: Record<string, string>;
};

export type UploadOutcome = void | boolean | { ok: boolean; id?: string; error?: string };

/** Return { ok: false } (or throw) to make the tool retry from sessionStorage. */
export type Uploader = (payload: ScreenshotPayload) => Promise<UploadOutcome> | UploadOutcome;

export type CaptureOptions = {
  /** Element, or CSS selector, or null for the whole page. */
  target?: Element | string | null;
  /** 1 = CSS pixels, 2 = retina. Capped at 2. Default 2. */
  scale?: number;
  /** Longest side of the output image. Default 1280. */
  maxWidth?: number;
  /** Mask every filled input/textarea/select. Default true. */
  maskFormValues?: boolean;
  /** JPEG quality to try first. Default 0.82, lowered if the image is huge. */
  quality?: number;
  /** CSS colour painted behind the shot. Default "#0b0b0f". */
  backgroundColor?: string;
};

export type CaptureResult = {
  image: string;
  width: number;
  height: number;
  maskedValues: number;
};

export type SendOptions = CaptureOptions & {
  /** Label for the receiving admin list. Default "manual-capture". */
  label?: string;
  note?: string;
  meta?: Record<string, string>;
  /** Your upload callback. Takes priority over uploadUrl. */
  upload?: Uploader;
  /** POST target. Expects JSON in, JSON { ok: true } out. */
  uploadUrl?: string;
  /** Extra request headers for uploadUrl, e.g. Authorization. */
  headers?: Record<string, string>;
  /** Send the image under this JSON key. Default "image". */
  fieldName?: string;
};

export type SendOutcome = { ok: true; id?: string } | { ok: false; error: string };

type Restore = () => void;

/* --------------------------------------------------------------- defaults */

const DEFAULTS = {
  scale: 2,
  maxWidth: 1280,
  maskFormValues: true,
  quality: 0.82,
  backgroundColor: "#0b0b0f",
  fieldName: "image",
};

const CARD_MASK = "•••• •••• •••• ••••";
const FIELD_MASK = "••••••";
const MAX_SCALE = 2;
/** data URLs above this get re-encoded smaller; ~2.6MB is a safe body size. */
const MAX_DATA_URL = 2_600_000;
const QUEUE_KEY = "portable-screenshot.pending.v1";
const MAX_QUEUE = 3;

/* ---------------------------------------------------------------- masking */

function maskField(
  field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  mask: string,
  restore: Restore[],
): boolean {
  const original = field.value;
  if (!original) return false;
  restore.push(() => {
    field.value = original;
  });
  field.value = mask;
  return true;
}

function maskText(element: HTMLElement, mask: string, restore: Restore[]): boolean {
  const original = element.textContent;
  if (!original?.trim()) return false;
  restore.push(() => {
    element.textContent = original;
  });
  element.textContent = mask;
  return true;
}

/** Replaces any 12-19 digit run sitting in loose text (a card number in a <p>). */
function redactDigitRuns(root: HTMLElement, restore: Restore[]): number {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hits: Text[] = [];
  let node = walker.nextNode();
  while (node) {
    const text = node as Text;
    if (/(?:\d[ -]?){12,19}\d/.test(text.data)) hits.push(text);
    node = walker.nextNode();
  }
  for (const text of hits) {
    const original = text.data;
    restore.push(() => {
      text.data = original;
    });
    text.data = original.replace(/(?:\d[ -]?){12,19}\d/g, CARD_MASK);
  }
  return hits.length;
}

/* --------------------------------------------------------------- encoding */

function encode(
  canvas: HTMLCanvasElement,
  quality: number,
  maxWidth: number,
  backgroundColor: string,
): { image: string; width: number; height: number } {
  const width = Math.min(canvas.width, maxWidth);
  const ratio = width / canvas.width;
  const height = Math.max(1, Math.round(canvas.height * ratio));
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const context = out.getContext("2d");
  if (!context) {
    return {
      image: canvas.toDataURL("image/jpeg", quality),
      width: canvas.width,
      height: canvas.height,
    };
  }
  context.fillStyle = backgroundColor;
  context.fillRect(0, 0, width, height);
  context.drawImage(canvas, 0, 0, width, height);
  return { image: out.toDataURL("image/jpeg", quality), width, height };
}

/* ------------------------------------------------------ element resolving */

export function resolveTarget(target: Element | string | null | undefined): HTMLElement | null {
  if (typeof document === "undefined") return null;
  if (!target || target === "page" || target === "body") return document.body;
  if (typeof target === "string") {
    try {
      return document.querySelector<HTMLElement>(target);
    } catch {
      return null;
    }
  }
  return target as HTMLElement;
}

/* ---------------------------------------------------------------- capture */

/**
 * Renders the page or an element to a masked JPEG data URL.
 * Pure DOM work: no network, no upload. Safe to call on its own.
 */
export async function captureMaskedScreenshot(
  options: CaptureOptions = {},
): Promise<CaptureResult> {
  if (typeof document === "undefined") throw new Error("Screenshots need a browser");

  const maxWidth = options.maxWidth ?? DEFAULTS.maxWidth;
  const backgroundColor = options.backgroundColor ?? DEFAULTS.backgroundColor;
  const target = resolveTarget(options.target) ?? document.body;
  const restore: Restore[] = [];
  let maskedValues = 0;

  try {
    // 1. anything the page explicitly tagged as sensitive
    target
      .querySelectorAll<HTMLElement>("[data-sensitive], [data-private], .card-number")
      .forEach((element) => {
        const mask = element.dataset["mask"] ?? CARD_MASK;
        if (
          element instanceof HTMLInputElement ||
          element instanceof HTMLTextAreaElement ||
          element instanceof HTMLSelectElement
        ) {
          if (maskField(element, mask, restore)) maskedValues += 1;
          return;
        }
        if (maskText(element, mask, restore)) maskedValues += 1;
      });

    // 2. card / password shaped fields, whatever their id
    target
      .querySelectorAll<HTMLInputElement>(
        "input[type=password], input[autocomplete^='cc-'], input#card-number, input#cvv, input#expiry",
      )
      .forEach((input) => {
        if (maskField(input, CARD_MASK, restore)) maskedValues += 1;
      });

    // 3. every remaining filled field, so a typed address / phone / email never
    //    ends up in the image. data-capture="show" opts one field back in.
    if (options.maskFormValues ?? DEFAULTS.maskFormValues) {
      target
        .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
          "input, textarea, select",
        )
        .forEach((field) => {
          if (field.dataset["capture"] === "show") return;
          if (
            field instanceof HTMLInputElement &&
            ["hidden", "checkbox", "radio", "file", "submit", "button"].includes(field.type)
          ) {
            return;
          }
          if (maskField(field, FIELD_MASK, restore)) maskedValues += 1;
        });
    }

    // 4. safety net for stray long digit runs
    maskedValues += redactDigitRuns(target, restore);

    const canvas = await html2canvas(target, {
      backgroundColor,
      scale: Math.min(options.scale ?? DEFAULTS.scale, MAX_SCALE),
      useCORS: true,
      logging: false,
      windowWidth: Math.max(document.documentElement.scrollWidth, window.innerWidth || 0),
      windowHeight: Math.max(document.documentElement.scrollHeight, window.innerHeight || 0),
      // data-no-capture is the escape hatch for embeds and decorative blocks
      ignoreElements: (element) => element.hasAttribute("data-no-capture"),
    });

    const quality = options.quality ?? DEFAULTS.quality;
    let encoded = encode(canvas, quality, maxWidth, backgroundColor);
    if (encoded.image.length > MAX_DATA_URL)
      encoded = encode(canvas, 0.55, maxWidth, backgroundColor);
    if (encoded.image.length > MAX_DATA_URL)
      encoded = encode(canvas, 0.4, maxWidth, backgroundColor);

    return { ...encoded, maskedValues };
  } finally {
    for (const undo of restore.reverse()) {
      try {
        undo();
      } catch {
        /* the element may be gone by now */
      }
    }
  }
}

/* ----------------------------------------------------------------- upload */

function describeViewport(): string {
  if (typeof window === "undefined") return "";
  return `${window.innerWidth}x${window.innerHeight}`;
}

function clip(value: string | undefined | null, max: number): string {
  return (value ?? "").trim().slice(0, max);
}

function buildPayload(shot: CaptureResult, options: SendOptions): ScreenshotPayload {
  const meta: Record<string, string> = {};
  for (const [key, value] of Object.entries(options.meta ?? {})) {
    meta[key] = String(value).slice(0, 200);
  }
  return {
    image: shot.image,
    label: clip(options.label, 64) || "manual-capture",
    note: clip(options.note, 400),
    pageUrl: window.location.href.slice(0, 600),
    pagePath: `${window.location.pathname}${window.location.search}`.slice(0, 200),
    pageTitle: document.title.slice(0, 200),
    viewport: describeViewport(),
    maskedValues: shot.maskedValues,
    createdAt: new Date().toISOString(),
    meta,
  };
}

function normalizeOutcome(outcome: UploadOutcome): SendOutcome {
  if (outcome === true) return { ok: true };
  if (outcome === false) return { ok: false, error: "Upload rejected" };
  if (outcome && typeof outcome === "object") {
    if (outcome.ok) return outcome.id ? { ok: true, id: outcome.id } : { ok: true };
    return { ok: false, error: outcome.error ?? "Upload rejected" };
  }
  // undefined / void: the callback resolved without complaining
  return { ok: true };
}

async function postToEndpoint(
  url: string,
  payload: ScreenshotPayload,
  headers: Record<string, string> | undefined,
  fieldName: string,
): Promise<SendOutcome> {
  const body: Record<string, unknown> = { ...payload };
  delete body["image"];
  body[fieldName] = payload.image;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(headers ?? {}) },
      body: JSON.stringify(body),
    });
    if (!response.ok) return { ok: false, error: `HTTP ${response.status}` };
    let id: string | undefined;
    try {
      const parsed = (await response.json()) as { id?: unknown; ok?: unknown };
      if (typeof parsed.id === "string") id = parsed.id;
      if (parsed.ok === false) return { ok: false, error: "Receiver said not ok" };
    } catch {
      /* an empty 204 body is fine */
    }
    return id ? { ok: true, id } : { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Upload failed" };
  }
}

function deliver(payload: ScreenshotPayload, options: SendOptions): Promise<SendOutcome> {
  const run = async (): Promise<SendOutcome> => {
    try {
      if (options.upload) return normalizeOutcome(await options.upload(payload));
      if (options.uploadUrl) {
        return await postToEndpoint(
          options.uploadUrl,
          payload,
          options.headers,
          options.fieldName ?? DEFAULTS.fieldName,
        );
      }
      return { ok: false, error: "No upload callback or uploadUrl configured" };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "Upload failed" };
    }
  };
  return run();
}

/* ------------------------------------------------------- pending queue */
// A button that navigates can unload the page before the upload finishes, so
// a failed payload is kept in sessionStorage and retried on the next load.
// Pass queueKey: null in send options to turn this off for a call.

function readQueue(key: string): ScreenshotPayload[] {
  try {
    const raw = window.sessionStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as ScreenshotPayload[]) : [];
    return Array.isArray(parsed) ? parsed.slice(-MAX_QUEUE) : [];
  } catch {
    return [];
  }
}

function writeQueue(key: string, items: ScreenshotPayload[]): void {
  try {
    if (items.length === 0) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, JSON.stringify(items.slice(-MAX_QUEUE)));
  } catch {
    /* private mode or quota: the direct upload still runs */
  }
}

/** Re-sends everything a navigation interrupted. Safe to call often. */
export async function flushPendingScreenshots(options: SendOptions = {}): Promise<number> {
  if (typeof window === "undefined") return 0;
  const pending = readQueue(QUEUE_KEY);
  if (pending.length === 0) return 0;
  let sent = 0;
  for (const payload of pending) {
    const outcome = await deliver(payload, options);
    if (outcome.ok) {
      writeQueue(
        QUEUE_KEY,
        readQueue(QUEUE_KEY).filter((item) => item.image !== payload.image),
      );
      sent += 1;
    }
  }
  return sent;
}

/* -------------------------------------------------------------- main call */

/**
 * Capture, mask, then send through your upload callback or upload URL.
 * This is the function a button should call.
 */
export async function captureAndSend(options: SendOptions = {}): Promise<SendOutcome> {
  if (typeof window === "undefined") return { ok: false, error: "No browser" };

  // If a previous capture was cut off by a navigation, retry it now. Harmless
  // when the queue is empty.
  void flushPendingScreenshots(options);

  let shot: CaptureResult;
  try {
    shot = await captureMaskedScreenshot(options);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Capture failed" };
  }

  const payload = buildPayload(shot, options);
  writeQueue(QUEUE_KEY, [
    ...readQueue(QUEUE_KEY).filter((i) => i.image !== payload.image),
    payload,
  ]);
  const outcome = await deliver(payload, options);
  if (outcome.ok) {
    writeQueue(
      QUEUE_KEY,
      readQueue(QUEUE_KEY).filter((item) => item.image !== payload.image),
    );
  }
  return outcome;
}

/* -------------------------------------------------- opt-in button binding */

export type BindOptions = Omit<SendOptions, "label" | "note" | "target">;

/**
 * Adds ONE delegated click listener that only reacts to elements carrying
 * data-screenshot="label". Every other click is untouched. Returns an unmount
 * function (call it from a useEffect cleanup).
 */
export function bindScreenshotButtons(options: BindOptions = {}): () => void {
  if (typeof window === "undefined") return () => {};

  const onClick = (event: MouseEvent) => {
    const origin = event.target as Element | null;
    const element = origin?.closest?.("[data-screenshot]") as HTMLElement | null;
    if (!element) return;

    const run = () => {
      void captureAndSend({
        ...options,
        label: element.dataset["screenshot"] ?? "button",
        note: element.dataset["screenshotNote"] ?? "",
        target: element.dataset["screenshotTarget"] ?? null,
      }).then((outcome) => {
        if (!outcome.ok) console.warn("[screenshot] capture failed:", outcome.error);
      });
    };

    if (element.dataset["screenshotWhen"] === "after") {
      window.setTimeout(run, 0);
      return;
    }
    run();
  };

  document.addEventListener("click", onClick, true);
  void flushPendingScreenshots(options);

  return () => document.removeEventListener("click", onClick, true);
}
