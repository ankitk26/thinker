import { createConfirm } from "@ui-sdk/react/alert-dialog";
import { createOverlays } from "@ui-sdk/react/overlays";
import { createToaster } from "@ui-sdk/react/toast";

export const overlays = createOverlays();
export const toaster = createToaster({ overlays });
export const confirm = createConfirm({ overlays });
