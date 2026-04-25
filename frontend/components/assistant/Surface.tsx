/**
 * Surface Component
 * 
 * Base surface component with glassmorphism support
 */

"use client"

import { cn } from "@/lib/utils"
import { forwardRef } from "react"

export interface SurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "glass" | "glass-premium" | "glass-card"
  hover?: boolean
  glow?: boolean
}

export const Surface = forwardRef<HTMLDivElement, SurfaceProps>(
  ({ variant = "default", hover = false, glow = false, className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          // Base styles
          "rounded-xl",
          
          // Variants
          variant === "glass" && "glass",
          variant === "glass-premium" && "glass-premium",
          variant === "glass-card" && "glass-card",
          
          // Effects
          hover && "hover-lift",
          glow && "glow-blue",
          
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }
)

Surface.displayName = "Surface"

