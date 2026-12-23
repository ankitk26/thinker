"use client"

import * as React from "react"
import * as TooltipPrimitive from "@ui-sdk/react/tooltip"
import { cn } from "cn"

function Tooltip({
  delay = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Tooltip>) {
  return <TooltipPrimitive.Tooltip delay={delay} {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.TooltipTrigger>) {
  return <TooltipPrimitive.TooltipTrigger {...props} />
}

/** Skin (ink plate, radius) lives in `pages/style.css` primitives. */
function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  // Portal to the document root by default, so tooltips never get clipped by
  // overflow containers like the log table's ScrollArea.
  container = typeof document === "undefined" ? undefined : document.body,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof TooltipPrimitive.TooltipContent>,
  "children"
> & {
  children?: React.ReactNode
}) {
  return (
    <TooltipPrimitive.TooltipContent
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      container={container}
      className={cn(
        "inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 px-3 py-1.5 text-xs data-starting-style:opacity-0 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards data-closed:zoom-out-95",
        className
      )}
      {...props}
    >
      {children}
    </TooltipPrimitive.TooltipContent>
  )
}

export { Tooltip, TooltipContent, TooltipTrigger }
