import { defineScheduled } from "void";
import { purgeAllExpiredDeletedGames } from "../src/server/queries";

// Weekly on Sunday and monthly on the 1st, at 03:00 UTC. Soft-deleted games
// vanish from the log right away; these runs permanently remove the play
// history of any game whose retention window has passed.
// Note: Cloudflare rejects `0` as day-of-week (error 10100) — use `sun`.
export const cron = ["0 3 * * sun", "0 3 1 * *"];

export default defineScheduled(async () => {
  await purgeAllExpiredDeletedGames();
});
