import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import type { ConfirmOptions } from "@ui-sdk/react/alert-dialog";
import { Button } from "@/components/ui/button";
import { confirm } from "./overlays";

/** Renders the confirm dialogs behind confirm(). Place once, near the root. */
export function AppOverlays() {
  return (
    <AlertDialog controller={confirm.controller}>
      <AlertDialogBackdrop className="fixed inset-0 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards" />
      <AlertDialogContent<ConfirmOptions>
        className="fixed top-1/2 left-1/2 z-50 grid w-full max-w-xs -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards data-closed:zoom-out-95"
        aria-label="Confirmation"
      >
        {(state) => (
          <>
            <div className="flex flex-col gap-2">
              <AlertDialogTitle className="font-heading text-base font-medium">
                {state.payload?.title}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-balance text-muted-foreground">
                {state.payload?.description}
              </AlertDialogDescription>
            </div>
            <div className="-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end">
              <AlertDialogClose render={<Button variant="outline" />}>
                {state.payload?.cancelLabel}
              </AlertDialogClose>
              <AlertDialogClose render={<Button />} value="confirm">
                {state.payload?.confirmLabel}
              </AlertDialogClose>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
