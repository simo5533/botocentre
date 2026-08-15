"use client"

import type React from "react"
import { cn } from "@/lib/utils"

type ChatTextContentProps = {
  text: string
  className?: string
  linkClassName?: string
}

/** Rendu léger : gras **…**, liens [label](url) et chemins /api/… cliquables. */
export function ChatTextContent({ text, className, linkClassName }: ChatTextContentProps) {
  const lines = text.split("\n")

  return (
    <div className={className}>
      {lines.map((line, i) => (
        <p key={i} className={cn("whitespace-pre-wrap break-words leading-relaxed", line.startsWith("#") && "font-semibold")}>
          {renderInline(line, linkClassName)}
        </p>
      ))}
    </div>
  )
}

function renderInline(line: string, linkClassName?: string) {
  const parts: React.ReactNode[] = []
  const re = /(\*\*(.+?)\*\*)|(\[([^\]]+)\]\(([^)]+)\))|(https?:\/\/[^\s]+)|(\/api\/[^\s)]+)/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0

  while ((m = re.exec(line)) !== null) {
    if (m.index > last) parts.push(line.slice(last, m.index))

    if (m[1] && m[2]) {
      parts.push(<strong key={k++}>{m[2]}</strong>)
    } else if (m[3] && m[4] && m[5]) {
      parts.push(
        <a
          key={k++}
          href={m[5]}
          target="_blank"
          rel="noopener noreferrer"
          className={cn("underline underline-offset-2 font-medium", linkClassName ?? "text-blue-600 hover:text-blue-800")}
        >
          {m[4]}
        </a>,
      )
    } else if (m[6]) {
      parts.push(
        <a
          key={k++}
          href={m[6]}
          target="_blank"
          rel="noopener noreferrer"
          className={cn("underline underline-offset-2 break-all font-medium", linkClassName ?? "text-blue-600 hover:text-blue-800")}
        >
          {m[6]}
        </a>,
      )
    } else if (m[7]) {
      parts.push(
        <a
          key={k++}
          href={m[7]}
          className={cn("underline underline-offset-2 break-all font-medium", linkClassName ?? "text-blue-600 hover:text-blue-800")}
        >
          {m[7]}
        </a>,
      )
    }
    last = m.index + m[0].length
  }

  if (last < line.length) parts.push(line.slice(last))
  return parts.length > 0 ? parts : line || "\u00a0"
}
