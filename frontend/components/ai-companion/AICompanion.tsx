"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { Bot, Loader2, Send, X, Sparkles } from "lucide-react"
import type { AgentChatResponse, AgentLocale, AgentTimelineStep } from "@/lib/agent/types"
import { cn } from "@/lib/utils"

export type AICompanionPortal = "admin" | "prof"

export interface AIPageContext {
  pageModule?: string | null
  selectedEntityType?: string | null
  selectedEntityId?: string | null
  contextLabel?: string | null
}

interface ChatMessage {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timeline?: AgentTimelineStep[]
  pendingActionId?: string | null
  confirmationSummary?: string | null
  suggestions?: string[]
  usedFallback?: boolean
  localModelAvailable?: boolean
  localModelError?: string | null
}

function moduleLabel(pathname: string, pageModule: string | null | undefined): string {
  if (pageModule) {
    const map: Record<string, string> = {
      dashboard: "Tableau de bord",
      tresorerie: "Trésorerie",
      students: "Élèves",
      inscriptions: "Demandes d’inscription",
      "inscription-application": "Inscription application",
      absences: "Absences",
      calendrier: "Calendrier",
      classes: "Classes",
      emploi: "Emploi du temps",
      notes: "Notes",
      messages: "Messages",
    }
    return map[pageModule] ?? pageModule
  }
  const seg = pathname.split("/").filter(Boolean)[1]
  return seg ? seg.replace(/-/g, " ") : "Portail"
}

function defaultSuggestions(portal: AICompanionPortal, pathname: string): string[] {
  if (portal === "prof") {
    return ["Mon emploi du temps", "Mes classes", "Absences récentes"]
  }
  if (pathname.includes("tresorerie")) {
    return ["Afficher les impayés", "Enregistrer un paiement"]
  }
  if (pathname.includes("inscription")) {
    return ["Demandes en attente", "Approuver une inscription"]
  }
  return ["Afficher les impayés", "Demandes en attente", "Lister les élèves"]
}

const ADMIN_WELCOME =
  "Bonjour ! Donnez-moi un ordre : créer un élève, enregistrer un paiement, approuver une inscription, lister les impayés, gérer absences / attestations / calendrier… Je l’exécute vraiment."

export function AICompanion({
  portal,
  pageContext,
}: {
  portal: AICompanionPortal
  pageContext?: AIPageContext
}) {
  const pathname = usePathname() || "/"
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [conversationId, setConversationId] = useState<string | undefined>()
  const [pendingBadge, setPendingBadge] = useState(false)
  const [modelHint, setModelHint] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        portal === "prof"
          ? "Bonjour — je suis l’Assistant IA BotoSchool (lecture). Demandez votre emploi du temps, vos classes ou les absences."
          : ADMIN_WELCOME,
    },
  ])
  const [adminSuggestions, setAdminSuggestions] = useState<string[]>([])
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const pageModule = pageContext?.pageModule ?? pathname.split("/").filter(Boolean)[1] ?? null
  const contextBadge =
    pageContext?.contextLabel ||
    (pageContext?.selectedEntityType && pageContext?.selectedEntityId
      ? `${pageContext.selectedEntityType} #${pageContext.selectedEntityId}`
      : `Contexte : ${moduleLabel(pathname, pageModule)}`)

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" })
      inputRef.current?.focus()
    }
  }, [open, messages, busy])

  useEffect(() => {
    if (!open || portal !== "admin") return
    fetch("/api/admin/chat/suggestions", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.suggestions)) {
          setAdminSuggestions(d.data.suggestions)
        }
      })
      .catch(() => {})
  }, [open, portal])

  const sendAdminMessage = useCallback(
    async (raw: string, prior: ChatMessage[]) => {
      const text = raw.trim()
      if (!text) return
      const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text }
      setMessages((m) => [...m, userMsg])
      setBusy(true)
      setInput("")
      setModelHint(null)

      const history = [...prior, userMsg]
        .filter((m) => m.id !== "welcome" && m.role !== "system")
        .slice(-10)
        .map((m) => ({
          role: m.role === "user" ? ("user" as const) : ("assistant" as const),
          content: m.content,
        }))

      try {
        const res = await fetch("/api/admin/chat", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: text, history }),
        })
        const json = await res.json()
        if (!res.ok || !json?.success) {
          setMessages((m) => [
            ...m,
            {
              id: `e-${Date.now()}`,
              role: "assistant",
              content: json?.error || "Impossible de joindre l’assistant.",
            },
          ])
          return
        }
        setMessages((m) => [
          ...m,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: String(json.data?.answer ?? ""),
          },
        ])
      } catch {
        setMessages((m) => [
          ...m,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: "Erreur réseau. Réessayez.",
          },
        ])
      } finally {
        setBusy(false)
      }
    },
    [],
  )

  const sendAgentMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text) return
      const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text }
      setMessages((m) => [...m, userMsg])
      setBusy(true)
      setInput("")

      try {
        const res = await fetch("/api/agent/chat", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            conversationId,
            pathname,
            pageModule,
            selectedEntityType: pageContext?.selectedEntityType ?? null,
            selectedEntityId: pageContext?.selectedEntityId ?? null,
            portal,
          }),
        })
        const json = await res.json()
        if (!res.ok || !json?.success) {
          setMessages((m) => [
            ...m,
            {
              id: `e-${Date.now()}`,
              role: "assistant",
              content: json?.error || "Impossible de joindre l’assistant.",
            },
          ])
          return
        }
        const data = json.data as AgentChatResponse
        setConversationId(data.conversationId)
        if (data.requiresConfirmation) setPendingBadge(true)
        if (data.localModelAvailable === false) {
          setModelHint(data.localModelError || "Modèle local indisponible")
        } else if (data.localModelAvailable) {
          setModelHint(null)
        }
        setMessages((m) => [
          ...m,
          {
            id: data.requestId,
            role: "assistant",
            content: data.message,
            timeline: data.timeline,
            pendingActionId: data.pendingActionId,
            confirmationSummary: data.confirmationSummary,
            suggestions: data.suggestions,
            usedFallback: data.usedFallback,
            localModelAvailable: data.localModelAvailable,
            localModelError: data.localModelError,
          },
        ])
      } catch {
        setMessages((m) => [
          ...m,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: "Erreur réseau. Réessayez.",
          },
        ])
      } finally {
        setBusy(false)
      }
    },
    [conversationId, pathname, pageModule, pageContext, portal],
  )

  const sendMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || busy) return
      if (portal === "admin") {
        await sendAdminMessage(text, messages)
        return
      }
      await sendAgentMessage(text)
    },
    [busy, portal, messages, sendAdminMessage, sendAgentMessage],
  )

  const confirmAction = async (pendingActionId: string) => {
    setBusy(true)
    try {
      const res = await fetch("/api/agent/confirm", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingActionId, portal }),
      })
      const json = await res.json()
      setPendingBadge(false)
      setMessages((m) => [
        ...m,
        {
          id: `c-${Date.now()}`,
          role: "assistant",
          content: json?.success
            ? json.data?.message || "Action confirmée."
            : json?.error || "Confirmation refusée.",
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  const cancelAction = async (pendingActionId: string) => {
    setBusy(true)
    try {
      await fetch("/api/agent/cancel", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingActionId, portal }),
      })
      setPendingBadge(false)
      setMessages((m) => [
        ...m,
        { id: `x-${Date.now()}`, role: "assistant", content: "Action annulée." },
      ])
    } finally {
      setBusy(false)
    }
  }

  const suggestions =
    portal === "admin"
      ? adminSuggestions.length > 0
        ? adminSuggestions
        : defaultSuggestions(portal, pathname)
      : (messages[messages.length - 1]?.suggestions ?? defaultSuggestions(portal, pathname))

  const dockOffset =
    portal === "prof"
      ? "bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-6"
      : "bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-6"

  return (
    <>
      <button
        type="button"
        aria-label="Assistant IA BotoSchool"
        title="Assistant IA BotoSchool"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "fixed right-4 z-[60] flex h-12 w-12 items-center justify-center rounded-full",
          "bg-white text-[#1D6FFF] shadow-[0_8px_28px_rgba(29,111,255,0.28)]",
          "ring-2 ring-[#1D6FFF]/25 transition hover:ring-[#1D6FFF]/45 focus-visible:outline-none focus-visible:ring-4",
          dockOffset,
        )}
      >
        <Bot className="h-6 w-6" strokeWidth={1.75} />
        {pendingBadge && (
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white" />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Assistant IA BotoSchool"
          className={cn(
            "fixed z-[61] flex flex-col overflow-hidden bg-white",
            "border border-[#1D6FFF]/15 shadow-[0_20px_50px_rgba(15,40,90,0.18)]",
            "inset-x-0 bottom-0 top-[8%] rounded-t-2xl",
            "sm:inset-auto sm:bottom-24 sm:right-4 sm:top-auto sm:h-[min(640px,78dvh)] sm:w-[420px] sm:rounded-2xl",
            portal === "prof" ? "sm:bottom-24" : "sm:bottom-24",
          )}
        >
          <header className="flex items-start gap-3 border-b border-slate-100 bg-gradient-to-b from-[#F5F9FF] to-white px-4 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1D6FFF]/10 text-[#1D6FFF]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#0B1F44]">Assistant IA BotoSchool</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <span className="rounded-md bg-[#0B1F44]/05 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#0B1F44]/80">
                  {portal === "prof" ? "Professeur" : "Administration"}
                </span>
                <span className="rounded-md bg-[#1D6FFF]/08 px-1.5 py-0.5 text-[10px] font-medium text-[#1D6FFF]">
                  {portal === "admin" ? "Ordres → actions" : contextBadge}
                </span>
                {portal !== "admin" && modelHint && (
                  <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">
                    Modèle local indisponible
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "ml-auto bg-[#1D6FFF] text-white"
                    : "bg-slate-50 text-slate-800 ring-1 ring-slate-100",
                )}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {portal !== "admin" && msg.usedFallback && (
                  <p className="mt-1 text-[10px] text-slate-400">Mode hors modèle local (heuristiques)</p>
                )}
                {portal !== "admin" && msg.timeline && msg.timeline.length > 0 && (
                  <ul className="mt-2 space-y-0.5 border-t border-slate-200/80 pt-2 text-[11px] text-slate-500">
                    {msg.timeline.map((s) => (
                      <li key={s.id} className="flex justify-between gap-2">
                        <span>{s.label}</span>
                        <span className="capitalize">{s.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {portal !== "admin" && msg.pendingActionId && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => cancelAction(msg.pendingActionId!)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => confirmAction(msg.pendingActionId!)}
                      className="rounded-lg bg-[#1D6FFF] px-3 py-1.5 text-xs font-medium text-white"
                    >
                      Confirmer
                    </button>
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Traitement…
              </div>
            )}
          </div>

          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3 py-2">
              {suggestions.slice(0, 3).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={busy}
                  onClick={() => sendMessage(s)}
                  className="rounded-full border border-[#1D6FFF]/20 bg-[#F5F9FF] px-2.5 py-1 text-[11px] font-medium text-[#1D6FFF] hover:bg-[#E8F1FF]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            className="flex items-end gap-2 border-t border-slate-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onSubmit={(e) => {
              e.preventDefault()
              void sendMessage(input)
            }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  void sendMessage(input)
                }
              }}
              placeholder="Écrire en français, darija, arabe ou anglais…"
              className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1D6FFF]/50 focus:ring-2 focus:ring-[#1D6FFF]/15"
              disabled={busy}
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Envoyer"
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#1D6FFF] text-white disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}

/** Export types for page-level context providers (future). */
export type { AgentLocale }
