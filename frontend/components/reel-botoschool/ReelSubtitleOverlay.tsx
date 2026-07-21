"use client"

import { AnimatePresence, motion } from "framer-motion"
import type { ReactNode } from "react"
import type { SubtitleCue } from "@/lib/reel-botoschool/voiceover"

type ReelSubtitleOverlayProps = {
  subtitle: SubtitleCue | null
  elapsedMs: number
}

/** Sous-titres modernes — safe zone mobile · mot par mot · cyan sur mots clés */
export function ReelSubtitleOverlay({ subtitle, elapsedMs }: ReelSubtitleOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[190px] z-50 flex justify-center px-8">
      <AnimatePresence mode="wait">
        {subtitle ? (
          <motion.div
            key={subtitle.index}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="max-w-[82%] rounded-[20px] px-7 py-3.5 text-center backdrop-blur-md"
            style={{
              background: "rgba(4, 20, 40, 0.42)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.35), 0 0 0 1px rgba(56,189,248,0.12)",
            }}
          >
            <p className="font-body text-[46px] font-semibold leading-[1.18] tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
              {renderWordByWord(subtitle, elapsedMs)}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function tokenMatchesHighlight(token: string, highlight: string): boolean {
  const clean = token.replace(/[?.!,;:—]/g, "").toLowerCase()
  const h = highlight.toLowerCase()
  return clean.includes(h) || h.includes(clean) || clean.split(/\s+/).some((w) => h.includes(w) && w.length > 2)
}

function renderWordByWord(cue: SubtitleCue, elapsedMs: number): ReactNode {
  const tokens = cue.text.split(/(\s+)/).filter((t) => t.length > 0)
  const cueDur = cue.endMs - cue.startMs
  const elapsed = Math.max(0, elapsedMs - cue.startMs)
  const wordTokens = tokens.filter((t) => t.trim())
  const msPerWord = cueDur / Math.max(wordTokens.length, 1)

  let wordIdx = 0
  return tokens.map((token, i) => {
    if (!token.trim()) return <span key={`sp-${i}`}> </span>

    const thisWordIdx = wordIdx
    wordIdx += 1
    const wordStart = thisWordIdx * msPerWord
    const visible = elapsed >= wordStart - 30
    const isHighlight = cue.highlight?.some((h) => tokenMatchesHighlight(token, h)) ?? false
    const isImportant = isHighlight && elapsed >= wordStart

    return (
      <motion.span
        key={`${cue.index}-${i}-${token}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{
          opacity: visible ? 1 : 0,
          y: visible ? 0 : 10,
          scale: isImportant ? [1, 1.06, 1] : 1,
        }}
        transition={{ duration: 0.14 }}
        className={isHighlight ? "text-cyan-300" : "text-white"}
      >
        {token}
      </motion.span>
    )
  })
}
