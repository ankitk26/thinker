import * as React from "react"
import { Input as InputPrimitive } from "@ui-sdk/react/input"
import { cn } from "cn"

/** Skin (border, radius, focus ring) lives in `pages/style.css` primitives. */
function Input({
  className,
  type,
  ...props
}: React.ComponentProps<typeof InputPrimitive>) {
  return (
    <InputPrimitive
      type={type}
      className={cn(
        "h-8 w-full min-w-0 px-2.5 py-1 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
