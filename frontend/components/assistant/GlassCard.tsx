/**
 * GlassCard Component
 * 
 * Premium card with glassmorphism and holographic effects
 */

"use client"

import { cn } from "@/lib/utils"
import { forwardRef } from "react"
import { Surface, SurfaceProps } from "./Surface"

export interface GlassCardProps extends Omit<SurfaceProps, "variant"> {
  variant?: "default" | "premium" | "elevated"
}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ variant = "default", className, children, ...props }, ref) => {
    const variantClass = 
      variant === "premium" ? "glass-premium" :
      variant === "elevated" ? "glass-card" :
      "glass"
    
    return (
      <Surface
        ref={ref}
        variant={variantClass as any}
        className={cn("p-6", className)}
        {...props}
      >
        {children}
      </Surface>
    )
  }
)

GlassCard.displayName = "GlassCard"

