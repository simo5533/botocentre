/**
 * Streaming Text Component
 * 
 * Displays text with streaming/typing effect
 */

"use client"

import { memo, useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export interface StreamingTextProps {
  text: string
  isStreaming?: boolean
  className?: string
}

export const StreamingText = memo(function StreamingText({
  text,
  isStreaming = false,
  className,
}: StreamingTextProps) {
  const [displayedText, setDisplayedText] = useState('')

  useEffect(() => {
    if (!isStreaming) {
      setDisplayedText(text)
      return
    }

    let currentIndex = 0
    const interval = setInterval(() => {
      if (currentIndex < text.length) {
        setDisplayedText(text.slice(0, currentIndex + 1))
        currentIndex++
      } else {
        clearInterval(interval)
      }
    }, 20) // Adjust speed as needed

    return () => clearInterval(interval)
  }, [text, isStreaming])

  return (
    <span className={cn(className)}>
      {displayedText}
      {isStreaming && displayedText.length < text.length && (
        <span className="inline-block w-2 h-4 bg-emerald-500 animate-pulse ml-1" />
      )}
    </span>
  )
})

