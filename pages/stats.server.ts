import { defineHandler } from "void";
import type { InferProps } from "void";
import { loadStatsData } from "../src/server/queries";

// ui-sdk components mount in the browser only; loaders still run here.
export const ssr = false;

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  return await loadStatsData(c);
});
