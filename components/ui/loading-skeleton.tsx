/**
 * Loading Skeleton Components
 * 
 * Composants de skeleton loading professionnels pour une meilleure UX
 */

import { cn } from "@/lib/utils"

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string
  variant?: 'default' | 'text' | 'circular' | 'rectangular'
  width?: string | number
  height?: string | number
  animate?: boolean
}

export function Skeleton({
  className,
  variant = 'default',
  width,
  height,
  animate = true,
  ...props
}: SkeletonProps) {
  const baseClasses = "bg-slate-200 dark:bg-slate-800 rounded"
  const variantClasses = {
    default: "rounded-md",
    text: "rounded",
    circular: "rounded-full",
    rectangular: "rounded-none",
  }
  
  const animationClass = animate ? "animate-pulse" : ""
  
  return (
    <div
      className={cn(
        baseClasses,
        variantClasses[variant],
        animationClass,
        className
      )}
      style={{
        width: width || undefined,
        height: height || undefined,
      }}
      {...props}
    />
  )
}

/**
 * Card Skeleton
 */
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("p-6 space-y-4", className)}>
      <Skeleton variant="rectangular" height="24px" width="60%" />
      <Skeleton variant="text" height="16px" width="100%" />
      <Skeleton variant="text" height="16px" width="80%" />
      <div className="flex gap-2 mt-4">
        <Skeleton variant="rectangular" height="40px" width="100px" />
        <Skeleton variant="rectangular" height="40px" width="100px" />
      </div>
    </div>
  )
}

/**
 * Chat Message Skeleton
 */
export function ChatMessageSkeleton() {
  return (
    <div className="flex gap-3 p-4">
      <Skeleton variant="circular" width="40px" height="40px" />
      <div className="flex-1 space-y-2">
        <Skeleton variant="text" height="16px" width="30%" />
        <Skeleton variant="text" height="16px" width="100%" />
        <Skeleton variant="text" height="16px" width="80%" />
      </div>
    </div>
  )
}

/**
 * Table Skeleton
 */
export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex gap-4 pb-2 border-b">
        <Skeleton variant="rectangular" height="20px" width="25%" />
        <Skeleton variant="rectangular" height="20px" width="25%" />
        <Skeleton variant="rectangular" height="20px" width="25%" />
        <Skeleton variant="rectangular" height="20px" width="25%" />
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 py-2">
          <Skeleton variant="text" height="16px" width="25%" />
          <Skeleton variant="text" height="16px" width="25%" />
          <Skeleton variant="text" height="16px" width="25%" />
          <Skeleton variant="text" height="16px" width="25%" />
        </div>
      ))}
    </div>
  )
}

/**
 * List Skeleton
 */
export function ListSkeleton({ items = 3 }: { items?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-3">
          <Skeleton variant="circular" width="48px" height="48px" />
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" height="18px" width="60%" />
            <Skeleton variant="text" height="14px" width="40%" />
          </div>
          <Skeleton variant="rectangular" height="32px" width="80px" />
        </div>
      ))}
    </div>
  )
}

