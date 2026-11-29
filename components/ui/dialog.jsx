"use client";
import * as DialogPrimitive from "@radix-ui/react-dialog";
export const Dialog = DialogPrimitive.Root;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;
export const DialogClose = DialogPrimitive.Close;
export function DialogContent({ children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/70" />
      <DialogPrimitive.Content
        {...props}
        className="fixed left-1/2 top-1/2 z-50 grid w-[min(93vw,480px)] -translate-x-1/2 -translate-y-1/2 gap-3 rounded-xl border border-neutral-600 bg-[#1c211d] p-6 text-neutral-100"
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
