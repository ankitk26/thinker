import { definePrimitive } from "@ui-sdk/core";

type GameLinkProps = { name: string; url: string };

/**
 * A link out to a game's site. Behavior only — the anchor, its target and
 * its labels come from the primitive; usage sites own the styling.
 */
const gameLink = definePrimitive({
  name: "game-link",
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({
    root: slot<GameLinkProps>({
      props: { name: "string", url: "string" },
      attrs: (_state, part) => ({
        href: part.props.url,
        target: "_blank",
        rel: "noreferrer",
        "aria-label": `Play ${part.props.name}`,
        title: `Play ${part.props.name}`,
      }),
    }),
  }),
});

export { gameLink };

export type { GameLinkProps };
