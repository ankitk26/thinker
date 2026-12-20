import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import type { ConfirmOptions } from "@ui-sdk/react/alert-dialog";
import { OverlayHost } from "@ui-sdk/react/overlays";
import { Toast, ToastDescription, ToastTitle } from "@ui-sdk/react/toast";
import { confirm, overlays } from "./overlays";

/** Renders app-wide toasts and confirm dialogs. Place once, near the root. */
export function AppOverlays() {
  return (
    <>
      <OverlayHost
        overlays={overlays}
        toast={{
          children: () => (
            <Toast>
              <div className="toast-stack">
                <ToastTitle />
                <ToastDescription />
              </div>
            </Toast>
          ),
        }}
      />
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
    </>
  );
}
