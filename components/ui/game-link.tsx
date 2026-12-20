import { createParts } from "@ui-sdk/react/primitive";
import { gameLink } from "@/src/lib/game-link";

const { Root: GameLink } = createParts(gameLink, { root: "a" });

export { GameLink };
