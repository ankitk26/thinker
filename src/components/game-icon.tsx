import { GameController } from "@phosphor-icons/react";
import { cn } from "cn";

/** Tile + glyph sizes, from the compact table row to the Discover card. */
const SIZES = {
  sm: { tile: "size-7 rounded-lg", img: "size-4.5", glyph: "size-4" },
  lg: { tile: "size-10 rounded-xl", img: "size-6", glyph: "size-5" },
} as const;

/**
 * A game's catalog icon inside a muted tile, with a controller glyph when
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

  return (
    <span className={cn("grid shrink-0 place-items-center bg-muted", sizes.tile, className)}>
      {iconLink ? (
        <img src={icon} alt="" loading="lazy" className={cn("rounded-sm", sizes.img)} />
      ) : (
        <GameController className={cn("text-muted-foreground", sizes.glyph)} aria-hidden="true" />
      )}
    </span>
  );
}
