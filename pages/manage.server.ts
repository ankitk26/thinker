import { defineHandler } from "void";
import type { InferProps } from "void";
import { loadUserData } from "../src/server/queries";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  return await loadUserData(c);
});
