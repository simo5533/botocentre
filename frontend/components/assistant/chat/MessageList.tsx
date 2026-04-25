/**
 * Message List Component
 * 
 * Scrollable message timeline with animations
 */

"use client"

import { ReactNode } from "react"

export interface MessageListProps {
  children: ReactNode
  className?: string
}

export function MessageList({ children, className }: MessageListProps) {
  return (
    <div className={`flex-1 overflow-y-auto space-y-4 ${className || ""}`}>
      {children}
    </div>
  )
}

