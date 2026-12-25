import { GameController } from "@phosphor-icons/react";
import { cn } from "cn";

/** Icon sizes, from the compact table row to the Discover card. */
const SIZES = {
  sm: { icon: "size-7", tile: "size-7 rounded-lg", glyph: "size-4" },
  lg: { icon: "size-10", tile: "size-10 rounded-xl", glyph: "size-5" },
} as const;

/**
 * A game's catalog icon at full size, with no tile background that would
 * crop or shrink it. A controller glyph on a muted tile is shown when
 * there is no usable icon. The URL check is the same rule as Discover:
 * reject protocol-relative URLs ("//host/x.svg"), which would inherit the
 * page scheme and can point anywhere.
 */
export function GameIcon({
  icon,
  size = "sm",
  className,
}: {
  icon: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const sizes = SIZES[size];

  const iconLink =
    icon !== null &&
    (/^https?:\/\//i.test(icon) || (icon.startsWith("/") && !icon.startsWith("//")));

  if (iconLink) {
    return (
      <img
        src={icon}
        alt=""
        loading="lazy"
        className={cn("block shrink-0", sizes.icon, className)}
      />
    );
  }

  return (
    <span className={cn("grid shrink-0 place-items-center bg-muted", sizes.tile, className)}>
      <GameController className={cn("text-muted-foreground", sizes.glyph)} aria-hidden="true" />
    </span>
  );
}
