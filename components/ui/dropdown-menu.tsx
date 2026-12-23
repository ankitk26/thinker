"use client"

import * as React from "react"
import * as MenuPrimitive from "@ui-sdk/react/menu"
import { cn } from "cn"

function DropdownMenu({
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Menu>) {
  return <MenuPrimitive.Menu {...props} />
}

function DropdownMenuTrigger({
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuTrigger>) {
  return <MenuPrimitive.MenuTrigger {...props} />
}

/** Skin (ink plate, radius) lives in `pages/style.css` primitives. */
function DropdownMenuContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "center",
  alignOffset = 0,
  // Portal to the document root by default, so menus never get clipped by
  // overflow or backdrop-filter containers like the sticky nav header.
  container = typeof document === "undefined" ? undefined : document.body,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuContent>) {
  return (
    <MenuPrimitive.MenuContent
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      container={container}
      className={cn(
        "z-50 min-w-[8rem] origin-(--transform-origin) overflow-hidden p-1 text-popover-foreground outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards data-closed:zoom-out-95",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuItem({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuItem>) {
  return (
    <MenuPrimitive.MenuItem
      className={cn(
        "relative flex cursor-default select-none items-center gap-2 px-2 py-1.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuLabel({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuGroupLabel>) {
  return (
    <MenuPrimitive.MenuGroupLabel
      className={cn("px-2 py-1.5 text-sm font-semibold", className)}
      {...props}
    />
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuSeparator>) {
  return (
    <MenuPrimitive.MenuSeparator
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
}
