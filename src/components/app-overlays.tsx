import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import type { ConfirmOptions } from "@ui-sdk/react/alert-dialog";
import { confirm } from "./overlays";

/** Renders the confirm dialogs behind confirm(). Place once, near the root. */
export function AppOverlays() {
  return (
    <AlertDialog controller={confirm.controller}>
      <AlertDialogBackdrop />
      <AlertDialogContent<ConfirmOptions>>
        {(state) => (
          <div className="dialog-stack">
            <AlertDialogTitle>{state.payload?.title}</AlertDialogTitle>
            <AlertDialogDescription>{state.payload?.description}</AlertDialogDescription>
            <div className="dialog-row">
              <AlertDialogClose>{state.payload?.cancelLabel}</AlertDialogClose>
              <AlertDialogClose data-variant="solid" value="confirm">
                {state.payload?.confirmLabel}
              </AlertDialogClose>
            </div>
          </div>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
