"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Native HTML <dialog> modal component following modern-web-guidance: `dialog`
 * - Opened via `dialog.showModal()` (never `open` attribute or `show()`)
 * - No redundant `role="dialog"`, `aria-modal`, or manual focus trap
 * - `aria-labelledby` points to the dialog heading
 * - Resets `dialog.returnValue = ''` on close
 * - Light-dismiss support via `closedby="any"` + pointer bounds fallback
 */
export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = "max-w-lg",
  closeOnOutsideClick = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  closeOnOutsideClick?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, [onClose]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...(closeOnOutsideClick ? ({ closedby: "any" } as Record<string, string>) : {})}
      onPointerDown={(e) => {
        if (!closeOnOutsideClick) return;
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (!closeOnOutsideClick) return;
        if (pressedOutsideRef.current && isOutside(e)) {
          dialogRef.current?.close();
        }
        pressedOutsideRef.current = false;
      }}
      className={cn(
        "dp-dialog m-auto w-[calc(100%-2rem)] rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
        maxWidthClass
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
        <div>
          <h2 id={titleId} className="text-base font-semibold tracking-tight">
            {title}
          </h2>
          {description && (
            <p
              id={descId}
              className="mt-1 text-xs text-slate-500 dark:text-slate-400"
            >
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Dialog schließen"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}
