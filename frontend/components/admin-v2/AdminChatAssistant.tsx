"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bot, Loader2, Send, Sparkles, X } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { cn } from "@/lib/utils"

type ChatMessage = {
  id: string
  sender: "user" | "assistant"
  text: string
}

interface AdminChatAssistantProps {
  open: boolean
  onClose?: () => void
  className?: string
}

function renderMarkdownLite(text: string) {
  return text.split("\n").map((line, i) => {
    const bold = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    return (
      <p
        key={i}
        className={cn("text-sm leading-relaxed text-slate-700", line.startsWith("#") && "font-semibold")}
        dangerouslySetInnerHTML={{ __html: bold || "&nbsp;" }}
      />
    )
  })
}

export function AdminChatAssistant({ open, onClose, className }: AdminChatAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!open) return
    fetch("/api/admin/chat/suggestions", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.suggestions)) {
          setSuggestions(d.data.suggestions)
        }
      })
      .catch(() => {})
  }, [open])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          sender: "assistant",
          text: "Bonjour ! Je suis votre **guide admin BoToSchool**. Demandez-moi comment utiliser une rubrique du panneau : étudiants, classes, absences, attestations, transport… Je réponds avec des étapes claires, comme une démo.",
        },
      ])
    }
  }, [open, messages.length])

  const sendQuestion = useCallback(
    async (text: string) => {
      const q = text.trim()
      if (!q || loading) return

      setError(null)
      setInput("")
      const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: "user", text: q }
      setMessages((prev) => [...prev, userMsg])
      setLoading(true)

      const history = [...messages, userMsg]
        .filter((m) => m.id !== "welcome")
        .slice(-10)
        .map((m) => ({
          role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
          content: m.text,
        }))

      try {
        const res = await fetch("/api/admin/chat", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: q, history }),
        })
        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Erreur assistant")
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: "assistant",
            text: data.data.answer as string,
          },
        ])
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur réseau")
      } finally {
        setLoading(false)
        textareaRef.current?.focus()
      }
    },
    [loading, messages],
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendQuestion(input)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={cn("overflow-hidden", className)}
          aria-label="Assistant IA guide admin"
        >
          <div className="admin-data-card portal-feather-card-no-feather mt-3 flex max-h-[min(70vh,520px)] flex-col overflow-hidden rounded-2xl border border-blue-100/60">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-white px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="admin-ai-robot-icon scale-75">
                  <Bot className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Guide admin IA</p>
                  <p className="text-xs text-slate-500">Comment utiliser le panneau BoToSchool</p>
                </div>
              </div>
              {onClose && (
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onClose}>
                  <X className="h-4 w-4" />
                  <span className="sr-only">Fermer</span>
                </Button>
              )}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3 sm:px-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "max-w-[95%] rounded-2xl px-3 py-2.5 sm:max-w-[88%]",
                    m.sender === "user"
                      ? "ml-auto bg-blue-600 text-white"
                      : "mr-auto border border-slate-100 bg-slate-50",
                  )}
                >
                  {m.sender === "user" ? (
                    <p className="text-sm leading-relaxed">{m.text}</p>
                  ) : (
                    <div className="space-y-1">{renderMarkdownLite(m.text)}</div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="mr-auto flex items-center gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Réflexion…
                </div>
              )}
              <div ref={endRef} />
            </div>

            {suggestions.length > 0 && messages.length <= 2 && (
              <div className="border-t border-slate-100 px-3 py-2">
                <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Sparkles className="h-3 w-3" /> Suggestions
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {suggestions.slice(0, 4).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void sendQuestion(s)}
                      className="shrink-0 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs text-blue-800 hover:bg-blue-100"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700" role="alert">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="border-t border-slate-100 p-3">
              <div className="flex gap-2">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ex. : Comment créer une classe ?"
                  rows={2}
                  className="admin-filter-input min-h-[44px] flex-1 resize-none py-2.5"
                  disabled={loading}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      void sendQuestion(input)
                    }
                  }}
                />
                <Button type="submit" disabled={loading || !input.trim()} className="shrink-0 self-end">
                  <Send className="h-4 w-4" />
                  <span className="sr-only">Envoyer</span>
                </Button>
              </div>
            </form>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
