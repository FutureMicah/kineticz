import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { captureAndSendReceipt, mountScreenshotTriggers } from "@/lib/screenshot-receipts";

/**
 * One listener for the whole app. It only acts on elements carrying
 * `data-screenshot`, so adding it here does not change any existing button.
 * Mounted once in __root.tsx, which is what makes the feature available on
 * every page instead of only on the page it was first written for.
 */
export function ScreenshotReceipts() {
  useEffect(() => mountScreenshotTriggers(), []);
  return null;
}

export type CaptureReceiptButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  label: string;
  note?: string;
  orderRef?: string;
  /** CSS selector for the element to capture; omit for the whole page. */
  target?: string;
  children?: ReactNode;
};

/**
 * Explicit "save this as a receipt" button for any page. No automatic capture:
 * the screenshot happens only when this button is pressed, and it is masked
 * before it leaves the browser.
 */
export function CaptureReceiptButton({
  label,
  note,
  orderRef,
  target,
  children,
  className,
  ...rest
}: CaptureReceiptButtonProps) {
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);

  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  return (
    <button
      type="button"
      aria-busy={busy}
      className={className}
      onClick={async () => {
        setBusy(true);
        const element = target ? document.querySelector(target) : null;
        const outcome = await captureAndSendReceipt({
          label,
          ...(note ? { note } : {}),
          ...(orderRef ? { orderRef } : {}),
          target: element,
          source: "button",
        });
        if (mounted.current) setBusy(false);
        if (outcome.ok) toast.success("Receipt sent to the admin");
        else toast.error(outcome.error || "Could not send the receipt");
      }}
      {...rest}
    >
      {busy ? <Loader2 className="mr-2 inline size-4 animate-spin" /> : <Camera className="mr-2 inline size-4" />}
      {children ?? "Save receipt"}
    </button>
  );
}
