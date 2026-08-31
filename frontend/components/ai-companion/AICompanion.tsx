"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { Loader2, Mic, MicOff, Send, Volume2, VolumeX, X } from "lucide-react"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import type { AgentChatResponse, AgentLocale, AgentTimelineStep } from "@/lib/agent/types"
import { ChatTextContent } from "@/frontend/components/chat-core/ChatTextContent"
import { stripMarkdownForSpeech } from "@/lib/chat-voice-helpers"
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  listenToSpeech,
  stopSpeechRecognition,
} from "@/lib/voice-utils"
import {
  isMobileDevice,
  registerMobileAudioElement,
  speakAssistantText,
  stopAssistantAudio,
  unlockMobileAudio,
} from "@/lib/mobile-tts"
import { cn } from "@/lib/utils"

export type AICompanionPortal = "admin" | "prof" | "student" | "parent"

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
      agent: "Agent IA",
    }
    return map[pageModule] ?? pageModule
  }
  const seg = pathname.split("/").filter(Boolean)[1]
  return seg ? seg.replace(/-/g, " ") : "Portail"
}

function defaultSuggestions(portal: AICompanionPortal, pathname: string): string[] {
  if (portal === "parent") {
    return ["Notes de l’enfant", "télécharger bulletin", "Absences", "Emploi du temps"]
  }
  if (portal === "student") {
    return ["Mes notes", "télécharger bulletin", "Mon emploi du temps", "Mes absences"]
  }
  if (portal === "prof") {
    return ["Mon emploi du temps", "télécharger emploi du temps", "ajoute absence", "ajoute notes aléatoires"]
  }
  if (pathname.includes("tresorerie")) {
    return ["Afficher les impayés", "Enregistrer un paiement"]
  }
  if (pathname.includes("inscription")) {
    return ["Demandes en attente", "Approuver une inscription"]
  }
  if (pathname.includes("/admin/agent")) {
    return [
      "télécharger emploi du temps 2ème année collège",
      "Afficher les impayés",
      "liste élèves",
      "download schedule",
    ]
  }
  return ["Afficher les impayés", "télécharger bulletin", "Demandes en attente", "Lister les élèves"]
}

function portalAuthHeaders(portal: AICompanionPortal): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (typeof window === "undefined") return headers
  if (portal === "parent") {
    const token = sessionStorage.getItem("parent-token")
    if (token) headers.Authorization = `Bearer ${token}`
  }
  return headers
}

const PARENT_WELCOME =
  "Bonjour ! Je suis l’Agent IA BotoSchool. Ex. « notes de l’enfant », « télécharger bulletin », « absences », « emploi du temps », « transport »."

const STUDENT_WELCOME =
  "Bonjour ! Je suis l’Agent IA BotoSchool. Ex. « mes notes », « télécharger bulletin », « mon emploi du temps », « génère une attestation », « mes absences »."

const ADMIN_WELCOME =
  "Bonjour ! Je suis l’Agent IA. Mots-clés simples : « ajoute Sara Benali sara@test.com », « supprime Omar Laasri », « montant Omar 2000 dh », « liste élèves », « impayés »."

const ADMIN_PAGE_WELCOME =
  "Bonjour ! Je suis l’Agent IA BotoSchool. Je peux exécuter des actions admin, générer des liens PDF (bulletin, emploi du temps, attestations) et répondre en français, anglais ou arabe. Ex. « télécharger emploi du temps 2ème année collège », « list students », « impayés »."

export type AICompanionVariant = "fab" | "page"

export function AICompanion({
  portal,
  pageContext,
  variant = "fab",
}: {
  portal: AICompanionPortal
  pageContext?: AIPageContext
  variant?: AICompanionVariant
}) {
  const pathname = usePathname() || "/"
  const panelId = useId()
  const isPageVariant = variant === "page"
  const [open, setOpen] = useState(isPageVariant)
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
        portal === "parent"
          ? PARENT_WELCOME
          : portal === "student"
          ? STUDENT_WELCOME
          : portal === "prof"
          ? "Bonjour ! Je suis l’Agent IA professeur. Ex. « mes classes », « emploi du temps », « ajoute absence Omar Laasri », « note Omar 15 », « mes élèves »."
          : isPageVariant
            ? ADMIN_PAGE_WELCOME
            : ADMIN_WELCOME,
    },
  ])
  const [adminSuggestions, setAdminSuggestions] = useState<string[]>([])
  const [isListening, setIsListening] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [hasUserInteracted, setHasUserInteracted] = useState(false)
  const [speechSupported, setSpeechSupported] = useState({ recognition: false, synthesis: false })
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const lastSpokenIdRef = useRef<string | null>(null)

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
    registerMobileAudioElement(audioRef.current)
    return () => registerMobileAudioElement(null)
  }, [open])

  useEffect(() => {
    setSpeechSupported({
      recognition: isSpeechRecognitionSupported(),
      synthesis: isSpeechSynthesisSupported() || isMobileDevice(),
    })
  }, [])

  useEffect(() => {
    const handleUserInteraction = () => {
      setHasUserInteracted(true)
      void unlockMobileAudio()
    }
    window.addEventListener("click", handleUserInteraction, { once: true })
    window.addEventListener("keydown", handleUserInteraction, { once: true })
    window.addEventListener("touchstart", handleUserInteraction, { once: true, passive: true })
    return () => {
      window.removeEventListener("click", handleUserInteraction)
      window.removeEventListener("keydown", handleUserInteraction)
      window.removeEventListener("touchstart", handleUserInteraction)
    }
  }, [])

  useEffect(() => {
    return () => {
      stopSpeechRecognition()
      stopAssistantAudio()
    }
  }, [])

  const speakAnswer = useCallback(
    async (text: string) => {
      if (!voiceEnabled) return
      const plain = stripMarkdownForSpeech(text)
      if (!plain) return
      try {
        stopAssistantAudio()
        if (isMobileDevice()) await unlockMobileAudio()
        await speakAssistantText(plain)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (!msg.includes("interrupted") && !msg.includes("not-allowed")) {
          if (isMobileDevice()) {
            setVoiceError("Impossible de lire la réponse. Vérifiez le volume et réessayez.")
          }
        }
      }
    },
    [voiceEnabled],
  )

  useEffect(() => {
    if (!open || busy || !voiceEnabled || !hasUserInteracted) return
    const last = messages[messages.length - 1]
    if (!last || last.role !== "assistant" || last.id === "welcome") return
    if (lastSpokenIdRef.current === last.id) return
    lastSpokenIdRef.current = last.id
    const timer = setTimeout(() => {
      void speakAnswer(last.content)
    }, 400)
    return () => clearTimeout(timer)
  }, [messages, busy, open, voiceEnabled, hasUserInteracted, speakAnswer])

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener("botoschool:open-agent", onOpen)
    return () => window.removeEventListener("botoschool:open-agent", onOpen)
  }, [])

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

  const sendAgentMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text) return
      stopAssistantAudio()
      await unlockMobileAudio()
      setHasUserInteracted(true)
      setVoiceError(null)
      const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text }
      setMessages((m) => [...m, userMsg])
      setBusy(true)
      setInput("")

      try {
        const res = await fetch("/api/agent/chat", {
          method: "POST",
          credentials: "include",
          headers: portalAuthHeaders(portal),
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
        const answerId = data.requestId
        const answerText = data.message
        lastSpokenIdRef.current = answerId
        setMessages((m) => [
          ...m,
          {
            id: answerId,
            role: "assistant",
            content: answerText,
            timeline: data.timeline,
            pendingActionId: data.pendingActionId,
            confirmationSummary: data.confirmationSummary,
            suggestions: data.suggestions,
            usedFallback: data.usedFallback,
            localModelAvailable: data.localModelAvailable,
            localModelError: data.localModelError,
          },
        ])
        if (voiceEnabled) void speakAnswer(answerText)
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
    [conversationId, pathname, pageModule, pageContext, portal, voiceEnabled, speakAnswer],
  )

  const sendMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || busy) return
      await sendAgentMessage(text)
    },
    [busy, sendAgentMessage],
  )

  const confirmAction = async (pendingActionId: string) => {
    setBusy(true)
    try {
      const res = await fetch("/api/agent/confirm", {
        method: "POST",
        credentials: "include",
        headers: portalAuthHeaders(portal),
        body: JSON.stringify({ pendingActionId, portal }),
      })
      const json = await res.json()
      setPendingBadge(false)
      const msgText = json?.success
        ? json.data?.message || "Action confirmée."
        : json?.error || "Confirmation refusée."
      const msgId = `c-${Date.now()}`
      lastSpokenIdRef.current = msgId
      setMessages((m) => [...m, { id: msgId, role: "assistant", content: msgText }])
      if (voiceEnabled) void speakAnswer(msgText)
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
        headers: portalAuthHeaders(portal),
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

  const handleVoiceInput = useCallback(async () => {
    if (!speechSupported.recognition) {
      setVoiceError("La reconnaissance vocale n'est pas supportée par votre navigateur.")
      return
    }
    if (isListening) {
      stopSpeechRecognition()
      setIsListening(false)
      return
    }
    setIsListening(true)
    setVoiceError(null)
    stopAssistantAudio()
    await unlockMobileAudio()
    setHasUserInteracted(true)
    try {
      const result = await listenToSpeech("fr-FR", (interim) => setInput(interim))
      setInput(result.transcript)
      setIsListening(false)
      if (result.transcript.trim() && result.confidence > 0.5) {
        await sendAgentMessage(result.transcript)
      }
    } catch (err) {
      setIsListening(false)
      setVoiceError(err instanceof Error ? err.message : "Erreur reconnaissance vocale")
    }
  }, [speechSupported.recognition, isListening, sendAgentMessage])

  const handleToggleVoice = useCallback(() => {
    const next = !voiceEnabled
    setVoiceEnabled(next)
    if (next) {
      setHasUserInteracted(true)
      void unlockMobileAudio()
    } else {
      stopAssistantAudio()
    }
  }, [voiceEnabled])

  const suggestions =
    messages[messages.length - 1]?.suggestions ??
    (adminSuggestions.length > 0 ? adminSuggestions : defaultSuggestions(portal, pathname))

  const dockOffset =
    portal === "admin"
      ? "bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-6"
      : "bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-6"

  return (
    <>
      {!isPageVariant && (
        <button
          type="button"
          aria-label="Agent IA BotoSchool"
          title="Agent IA BotoSchool"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "fixed right-4 z-[60] flex h-14 w-14 items-center justify-center rounded-full",
            "bg-white shadow-[0_8px_28px_rgba(29,111,255,0.28)]",
            "ring-2 ring-[#1D6FFF]/25 transition hover:ring-[#1D6FFF]/45 focus-visible:outline-none focus-visible:ring-4",
            dockOffset,
          )}
        >
          <AgentIALogo size={44} className="rounded-full" priority />
          {pendingBadge && (
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white" />
          )}
        </button>
      )}

      {(isPageVariant || open) && (
        <div
          id={panelId}
          role={isPageVariant ? undefined : "dialog"}
          aria-label="Agent IA BotoSchool"
          className={cn(
            "flex flex-col overflow-hidden bg-white",
            isPageVariant
              ? "h-full min-h-[min(720px,calc(100dvh-14rem))] rounded-2xl border border-[#1D6FFF]/12 shadow-[0_12px_40px_rgba(15,40,90,0.08)]"
              : cn(
                  "fixed z-[61] border border-[#1D6FFF]/15 shadow-[0_20px_50px_rgba(15,40,90,0.18)]",
                  "inset-x-0 bottom-0 top-[8%] rounded-t-2xl",
                  "sm:inset-auto sm:bottom-24 sm:right-4 sm:top-auto sm:h-[min(640px,78dvh)] sm:w-[420px] sm:rounded-2xl",
                  portal === "prof" ? "sm:bottom-24" : "sm:bottom-24",
                ),
          )}
        >
          <audio
            ref={audioRef}
            preload="auto"
            playsInline
            className="pointer-events-none fixed h-0 w-0 opacity-0"
            aria-hidden
          />
          <header className="flex items-start gap-3 border-b border-slate-100 bg-gradient-to-b from-[#F5F9FF] to-white px-4 py-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-[#1D6FFF]/15">
              <AgentIALogo size={44} priority={isPageVariant} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#0B1F44]">Agent IA BotoSchool</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <span className="rounded-md bg-[#0B1F44]/05 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#0B1F44]/80">
                  {portal === "parent"
                    ? "Parent"
                    : portal === "student"
                    ? "Élève"
                    : portal === "prof"
                    ? "Professeur"
                    : "Administration"}
                </span>
                <span className="rounded-md bg-[#1D6FFF]/08 px-1.5 py-0.5 text-[10px] font-medium text-[#1D6FFF]">
                  {contextBadge}
                </span>
                {modelHint && (
                  <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">
                    Modèle local indisponible
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              {speechSupported.synthesis && (
                <button
                  type="button"
                  aria-label={voiceEnabled ? "Désactiver la voix" : "Activer la voix"}
                  title={voiceEnabled ? "Désactiver la voix" : "Activer la voix"}
                  onClick={handleToggleVoice}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
              )}
              {!isPageVariant && (
                <button
                  type="button"
                  aria-label="Fermer"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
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
                <ChatTextContent
                  text={msg.content}
                  className="text-sm"
                  linkClassName={msg.role === "user" ? "text-white/95 hover:text-white" : "text-[#1D6FFF] hover:text-[#1558CC]"}
                />
                {msg.usedFallback && (
                  <p className="mt-1 text-[10px] text-slate-400">Mode hors modèle local (écritures toujours possibles)</p>
                )}
                {msg.timeline && msg.timeline.length > 0 && (
                  <ul className="mt-2 space-y-0.5 border-t border-slate-200/80 pt-2 text-[11px] text-slate-500">
                    {msg.timeline.map((s) => (
                      <li key={s.id} className="flex justify-between gap-2">
                        <span>{s.label}</span>
                        <span className="capitalize">{s.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {msg.pendingActionId && (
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
                {msg.role === "assistant" && msg.id !== "welcome" && voiceEnabled && speechSupported.synthesis && (
                  <button
                    type="button"
                    onClick={() => {
                      void unlockMobileAudio()
                      setHasUserInteracted(true)
                      void speakAnswer(msg.content)
                    }}
                    className="mt-2 flex items-center gap-1 rounded-lg border border-[#1D6FFF]/25 bg-white px-2 py-1 text-[11px] font-medium text-[#1D6FFF] hover:bg-[#F5F9FF]"
                  >
                    <Volume2 className="h-3 w-3" />
                    {isMobileDevice() ? "Écouter" : "Relire à voix haute"}
                  </button>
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
              {suggestions.slice(0, isPageVariant ? 5 : 3).map((s) => (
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

          {voiceError && (
            <p className="border-t border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
              {voiceError}
            </p>
          )}

          <form
            className="flex items-end gap-2 border-t border-slate-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onSubmit={(e) => {
              e.preventDefault()
              void sendMessage(input)
            }}
          >
            {speechSupported.recognition && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleVoiceInput()}
                aria-label={isListening ? "Arrêter l'écoute" : "Parler"}
                title={isListening ? "Arrêter l'écoute" : "Parler"}
                className={cn(
                  "flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border",
                  isListening
                    ? "border-red-300 bg-red-50 text-red-600"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                )}
              >
                {isListening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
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
              placeholder={isListening ? "Écoute en cours… parlez" : "Écrire ou parler (fr, darija, arabe…)"}
              className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1D6FFF]/50 focus:ring-2 focus:ring-[#1D6FFF]/15"
              disabled={busy || isListening}
            />
            <button
              type="submit"
              disabled={busy || isListening || !input.trim()}
              aria-label="Envoyer"
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#1D6FFF] text-white disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          {isListening && (
            <p className="flex items-center gap-2 border-t border-blue-50 bg-blue-50/50 px-4 py-2 text-xs text-[#1D6FFF]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#1D6FFF]" />
              Écoute en cours… parlez maintenant
            </p>
          )}
        </div>
      )}
    </>
  )
}

/** Export types for page-level context providers (future). */
export type { AgentLocale }
