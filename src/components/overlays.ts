import { createConfirm } from "@ui-sdk/react/alert-dialog";
import { createOverlays } from "@ui-sdk/react/overlays";

export const overlays = createOverlays();
export const confirm = createConfirm({ overlays });
