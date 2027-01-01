// Masked screenshot capture, usable on any page of the shop.
//
// Nothing here is automatic: a page or a button opts in (see
// src/lib/screenshot-receipts.ts) and only then does html2canvas read the DOM.
// Before the render every typed form value is swapped for a mask, elements
// tagged data-sensitive / data-private are blanked, and stray long digit runs
// (card numbers) are redacted. Everything is restored in a finally block.
//
// The data URL this returns is never uploaded from here; callers hand it to
// submitScreenshotReceipt so the receipt lands in the admin console.

import html2canvas from "html2canvas-pro";

const DEFAULT_MASK = "•••• •••• •••• ••••";
const FORM_MASK = "••••••";
const MAX_OUTPUT_WIDTH = 1280;
const MAX_SCALE = 2;

export type CaptureResult = {
  dataUrl: string;
  width: number;
  height: number;
  /** How many values were hidden before the render. Shown in the admin receipt. */
  maskedValues: number;
};

export type CaptureOptions = {
  /** Element to capture. Defaults to document.body (the whole page). */
  target?: HTMLElement | Element | null;
  /** 1 = CSS pixels, 2 = retina. Capped at 2. */
  scale?: number;
  /** Mask every filled input/textarea. Default true: never leak typed data. */
  maskFormValues?: boolean;
};

type Restore = () => void;

function maskField(
  field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  mask: string,
  restore: Restore[],
) {
  const original = field.value;
  if (!original) return false;
  restore.push(() => {
    field.value = original;
  });
  field.value = mask;
  return true;
}

function maskText(element: HTMLElement, mask: string, restore: Restore[]) {
  if (!element.textContent?.trim()) return false;
  const original = element.textContent;
  restore.push(() => {
    element.textContent = original;
  });
  element.textContent = mask;
  return true;
}

/** Replaces any 12+ digit run that slipped outside a tagged field. */
function redactDigitRuns(root: HTMLElement, restore: Restore[]) {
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
    text.data = original.replace(/(?:\d[ -]?){12,19}\d/g, DEFAULT_MASK);
  }
  return hits.length;
}

function encode(canvas: HTMLCanvasElement, quality: number) {
  const width = Math.min(canvas.width, MAX_OUTPUT_WIDTH);
  const ratio = width / canvas.width;
  const height = Math.max(1, Math.round(canvas.height * ratio));
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const context = out.getContext("2d");
  if (!context) {
    return { dataUrl: canvas.toDataURL("image/jpeg", quality), width: canvas.width, height: canvas.height };
  }
  context.fillStyle = "#0b0b0f";
  context.fillRect(0, 0, width, height);
  context.drawImage(canvas, 0, 0, width, height);
  return { dataUrl: out.toDataURL("image/jpeg", quality), width, height };
}

export async function captureMaskedScreenshot(options: CaptureOptions = {}): Promise<CaptureResult> {
  if (typeof document === "undefined") throw new Error("Screenshots need a browser");

  const target = (options.target ?? document.body) as HTMLElement;
  const restore: Restore[] = [];
  let maskedValues = 0;

  try {
    // 1. anything the page explicitly marked as sensitive
    target.querySelectorAll<HTMLElement>("[data-sensitive], [data-private], .card-number").forEach((element) => {
      const mask = element.dataset["mask"] ?? DEFAULT_MASK;
      if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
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
        if (maskField(input, DEFAULT_MASK, restore)) maskedValues += 1;
      });

    // 3. every remaining filled field, so an address, phone or email typed by a
    //    customer never ends up on a receipt image. Opt one back in with
    //    data-capture="show".
    if (options.maskFormValues !== false) {
      target.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea").forEach((field) => {
        if (field.dataset["capture"] === "show") return;
        if (field instanceof HTMLInputElement && ["hidden", "checkbox", "radio", "file", "submit"].includes(field.type)) {
          return;
        }
        if (field.value && maskField(field, FORM_MASK, restore)) maskedValues += 1;
      });
    }

    // 4. safety net for stray long digit runs
    maskedValues += redactDigitRuns(target, restore);

    const canvas = await html2canvas(target, {
      backgroundColor: "#0b0b0f",
      scale: Math.min(options.scale ?? MAX_SCALE, MAX_SCALE),
      useCORS: true,
      logging: false,
      windowWidth: Math.max(document.documentElement.scrollWidth, window.innerWidth || 0),
      windowHeight: Math.max(document.documentElement.scrollHeight, window.innerHeight || 0),
      // data-no-capture is the escape hatch for decorative or third-party embeds
      ignoreElements: (element) => element.hasAttribute("data-no-capture"),
    });

    let encoded = encode(canvas, 0.82);
    if (encoded.dataUrl.length > 2_600_000) encoded = encode(canvas, 0.55);
    if (encoded.dataUrl.length > 2_600_000) encoded = encode(canvas, 0.4);

    return { ...encoded, maskedValues };
  } finally {
    for (const undo of restore.reverse()) {
      try {
        undo();
      } catch {
        /* the element may be gone after the capture */
      }
    }
  }
}

export function describeViewport() {
  if (typeof window === "undefined") return "";
  return `${window.innerWidth}x${window.innerHeight}`;
}
