"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import type { AgentChatResponse, AgentLocale, AgentTimelineStep } from "@/lib/agent/types"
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
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import {
  AgentShell,
  AgentHeader,
  AgentEmptyState,
  AgentMessage,
  AgentComposer,
  AgentQuickActions,
  AgentPromptBook,
  ADMIN_EMPTY_ACTIONS,
} from "@/frontend/components/agent-ui"
import type { AgentComposerAttachment } from "@/frontend/components/agent-ui/AgentComposer"
import type { EmptyAction } from "@/frontend/components/agent-ui/AgentSidebar"
import type { AICompanionPortal, AICompanionVariant } from "@/frontend/components/agent-ui/types"
import { Users, Calendar, CreditCard, FileText } from "lucide-react"

const MAX_AGENT_ATTACHMENTS = 3
const MAX_AGENT_FILE_BYTES = 4 * 1024 * 1024
const ALLOWED_AGENT_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
])

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ""))
    reader.onerror = () => reject(new Error("Lecture fichier impossible"))
    reader.readAsDataURL(file)
  })
}

export type { AICompanionPortal, AICompanionVariant }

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
  attachments?: AgentComposerAttachment[]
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
      inscriptions: "Inscriptions",
      "inscription-application": "Inscription application",
      absences: "Absences",
      calendrier: "Calendrier",
      classes: "Groupes",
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
    return ["Notes de l'enfant", "télécharger bulletin", "Absences", "Emploi du temps"]
  }
  if (portal === "student") {
    return ["Mes notes", "télécharger bulletin", "Mon emploi du temps", "Mes absences"]
  }
  if (portal === "prof") {
    return ["Mon emploi du temps", "ajoute absence", "mes groupes", "mes élèves"]
  }
  if (pathname.includes("tresorerie") || pathname.includes("payments")) {
    return ["Afficher les impayés", "Enregistrer un paiement", "liste élèves"]
  }
  if (pathname.includes("inscription")) {
    return ["Demandes en attente", "liste inscriptions en attente"]
  }
  if (pathname.includes("students")) {
    return ["Ajouter un élève", "liste élèves", "Rechercher un élève"]
  }
  if (pathname.includes("absences")) {
    return ["liste absences", "ajoute absence", "Absences aujourd'hui"]
  }
  if (pathname.includes("/admin/agent")) {
    return ["liste élèves", "impayés", "génère emploi du temps #25", "liste groupes"]
  }
  if (pathname.includes("dashboard")) {
    return ["stats", "impayés", "liste absences", "Demandes en attente"]
  }
  return ["impayés", "liste élèves", "liste groupes", "télécharger bulletin"]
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

const WELCOME_SHORT: Record<AICompanionPortal, string> = {
  admin:
    "Bonjour 👋\nJe suis l'Agent IA de Boto Center.\n\nJe réponds uniquement aux questions du centre : élèves, absences, paiements, inscriptions et documents. Vous pouvez aussi m'envoyer une photo ou un fichier.\n\nQue souhaitez-vous faire ?",
  prof:
    "Bonjour 👋\nJe suis l'Agent IA professeur de Boto Center.\n\nEmploi du temps, absences, notes et listes d'élèves. Photos et documents acceptés.\n\nQue souhaitez-vous faire ?",
  student:
    "Bonjour 👋\nJe suis l'Agent IA de Boto Center.\n\nNotes, bulletins, emploi du temps et attestations. Vous pouvez m'envoyer une photo ou un document.\n\nQue souhaitez-vous faire ?",
  parent:
    "Bonjour 👋\nJe suis l'Agent IA de Boto Center.\n\nNotes, absences, emploi du temps et documents de vos enfants. Photos et fichiers acceptés.\n\nQue souhaitez-vous faire ?",
}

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
  const router = useRouter()
  const panelId = useId()
  const isPageVariant = variant === "page"
  const [open, setOpen] = useState(isPageVariant)
  const [bookOpen, setBookOpen] = useState(false)
  const [input, setInput] = useState("")
  const [attachments, setAttachments] = useState<AgentComposerAttachment[]>([])
  const [busy, setBusy] = useState(false)
  const [conversationId, setConversationId] = useState<string | undefined>()
  const [pendingBadge, setPendingBadge] = useState(false)
  const [modelHint, setModelHint] = useState<string | null>(null)
  const [keyboardOffset, setKeyboardOffset] = useState(0)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", content: WELCOME_SHORT[portal] },
  ])
  const [adminSuggestions, setAdminSuggestions] = useState<string[]>([])
  const [isListening, setIsListening] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [hasUserInteracted, setHasUserInteracted] = useState(false)
  const [speechSupported, setSpeechSupported] = useState({ recognition: false, synthesis: false })
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const lastSpokenIdRef = useRef<string | null>(null)

  const pageModule = pageContext?.pageModule ?? pathname.split("/").filter(Boolean)[1] ?? null
  const contextBadge =
    pageContext?.contextLabel ||
    (pageContext?.selectedEntityType && pageContext?.selectedEntityId
      ? `${pageContext.selectedEntityType} #${pageContext.selectedEntityId}`
      : moduleLabel(pathname, pageModule))

  const hasUserMessages = messages.some((m) => m.role === "user")
  const showEmptyState = !hasUserMessages && !busy

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (isPageVariant || !open || typeof document === "undefined") return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open, isPageVariant])

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" })
    }
  }, [open, messages, busy])

  useEffect(() => {
    if (!open || typeof window === "undefined") return
    const vv = window.visualViewport
    if (!vv) return
    const update = () => {
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      setKeyboardOffset(offset > 50 ? offset : 0)
    }
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    update()
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
    }
  }, [open])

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
        if (!msg.includes("interrupted") && !msg.includes("not-allowed") && isMobileDevice()) {
          setVoiceError("Impossible de lire la réponse. Vérifiez le volume.")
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
    const timer = setTimeout(() => void speakAnswer(last.content), 400)
    return () => clearTimeout(timer)
  }, [messages, busy, open, voiceEnabled, hasUserInteracted, speakAnswer])

  const openCompanion = useCallback(() => {
    if (portal === "admin") {
      router.push("/admin/agent")
      return
    }
    setOpen(true)
    setHasUserInteracted(true)
  }, [portal, router])

  useEffect(() => {
    window.addEventListener("botoschool:open-agent", openCompanion)
    return () => window.removeEventListener("botoschool:open-agent", openCompanion)
  }, [openCompanion])

  useEffect(() => {
    if (!isPageVariant) setOpen(false)
  }, [pathname, isPageVariant])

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
    async (raw: string, files: AgentComposerAttachment[] = []) => {
      const text = raw.trim()
      if (!text && files.length === 0) return
      stopAssistantAudio()
      await unlockMobileAudio()
      setHasUserInteracted(true)
      setVoiceError(null)
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text || (files.length > 0 ? "Fichier(s) envoyé(s)" : ""),
        attachments: files.length > 0 ? files : undefined,
      }
      setMessages((m) => [...m, userMsg])
      setBusy(true)
      setInput("")
      setAttachments([])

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
            attachments: files.map(({ name, mimeType, size, dataUrl }) => ({
              name,
              mimeType,
              size,
              dataUrl,
            })),
          }),
        })
        const json = await res.json()
        if (!res.ok || !json?.success) {
          setMessages((m) => [
            ...m,
            {
              id: `e-${Date.now()}`,
              role: "assistant",
              content: json?.error || "Impossible de joindre l'assistant.",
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
        lastSpokenIdRef.current = answerId
        setMessages((m) => [
          ...m,
          {
            id: answerId,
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
        if (voiceEnabled) void speakAnswer(data.message)
      } catch {
        setMessages((m) => [
          ...m,
          { id: `e-${Date.now()}`, role: "assistant", content: "Erreur réseau. Réessayez." },
        ])
      } finally {
        setBusy(false)
      }
    },
    [conversationId, pathname, pageModule, pageContext, portal, voiceEnabled, speakAnswer],
  )

  const handleAttachFiles = useCallback(async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const incoming = Array.from(fileList)
    const next: AgentComposerAttachment[] = []
    for (const file of incoming) {
      if (!ALLOWED_AGENT_MIME.has(file.type)) {
        setVoiceError(`Type non autorisé : ${file.name}. PDF, images, Word ou texte uniquement.`)
        continue
      }
      if (file.size > MAX_AGENT_FILE_BYTES) {
        setVoiceError(`${file.name} dépasse 4 Mo.`)
        continue
      }
      try {
        const dataUrl = await readFileAsDataUrl(file)
        next.push({
          id: `${Date.now()}-${file.name}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          dataUrl,
        })
      } catch {
        setVoiceError(`Impossible de lire ${file.name}`)
      }
    }
    if (next.length === 0) return
    setVoiceError(null)
    setAttachments((prev) => [...prev, ...next].slice(0, MAX_AGENT_ATTACHMENTS))
  }, [])

  const sendMessage = useCallback(
    async (raw: string, files?: AgentComposerAttachment[]) => {
      const pendingFiles = files ?? attachments
      const text = raw.trim()
      if ((!text && pendingFiles.length === 0) || busy) return
      setBookOpen(false)
      await sendAgentMessage(text, pendingFiles)
    },
    [busy, sendAgentMessage, attachments],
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
      setMessages((m) => [...m, { id: `x-${Date.now()}`, role: "assistant", content: "Action annulée." }])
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

  const emptyActions: EmptyAction[] =
    portal === "admin"
      ? ADMIN_EMPTY_ACTIONS
      : portal === "prof"
        ? [
            { id: "1", icon: Calendar, title: "EDT", subtitle: "Mon emploi du temps", prompt: "emploi du temps" },
            { id: "2", icon: Users, title: "Absences", subtitle: "Ajouter une absence", prompt: "ajoute absence" },
            { id: "3", icon: Users, title: "Élèves", subtitle: "Mes élèves", prompt: "mes élèves" },
            { id: "4", icon: FileText, title: "Notes", subtitle: "Saisir une note", prompt: "note omar 15" },
          ]
        : portal === "student"
          ? [
              { id: "1", icon: FileText, title: "Notes", subtitle: "Mes notes", prompt: "mes notes" },
              { id: "2", icon: Calendar, title: "EDT", subtitle: "Mon emploi du temps", prompt: "mon emploi du temps" },
              { id: "3", icon: FileText, title: "Bulletin", subtitle: "Télécharger", prompt: "télécharger bulletin" },
              { id: "4", icon: CreditCard, title: "Paiements", subtitle: "Mes paiements", prompt: "mes paiements" },
            ]
          : [
              { id: "1", icon: Users, title: "Enfants", subtitle: "Mes enfants", prompt: "mes enfants" },
              { id: "2", icon: FileText, title: "Notes", subtitle: "Notes des enfants", prompt: "notes de l'enfant" },
              { id: "3", icon: Calendar, title: "EDT", subtitle: "Emploi du temps", prompt: "emploi du temps" },
              { id: "4", icon: FileText, title: "Documents", subtitle: "Bulletins", prompt: "télécharger bulletin" },
            ]

  const chatPanel = (
    <AgentShell
      id={panelId}
      variant={isPageVariant ? "page" : "fab"}
      role={isPageVariant ? undefined : "dialog"}
      ariaLabel="Agent IA BotoSchool"
      keyboardOffset={keyboardOffset}
      className={isPageVariant ? "h-full min-h-0" : undefined}
    >
      <audio ref={audioRef} preload="auto" playsInline className="pointer-events-none fixed h-0 w-0 opacity-0" aria-hidden />

      <AgentHeader
        portal={portal}
        contextBadge={contextBadge}
        modelHint={modelHint}
        voiceEnabled={voiceEnabled}
        speechSynthesisSupported={speechSupported.synthesis}
        isPageVariant={isPageVariant}
        pendingBadge={pendingBadge}
        onToggleVoice={handleToggleVoice}
        onToggleBook={() => setBookOpen((v) => !v)}
        bookOpen={bookOpen}
        onClose={!isPageVariant ? () => setOpen(false) : undefined}
      />

      {bookOpen ? (
        <AgentPromptBook
          portal={portal}
          onSelect={(text) => {
            setInput(text)
            setBookOpen(false)
            requestAnimationFrame(() => inputRef.current?.focus())
          }}
        />
      ) : (
        <div ref={listRef} className="agent-messages space-y-3 px-3 py-3 sm:px-4">
          {showEmptyState ? (
            <AgentEmptyState
              actions={emptyActions}
              disabled={busy}
              onAction={(p) => void sendMessage(p)}
            />
          ) : (
            messages
              .filter((m) => m.id !== "welcome" || hasUserMessages)
              .map((msg) => (
                <AgentMessage
                  key={msg.id}
                  message={msg}
                  busy={busy}
                  voiceEnabled={voiceEnabled}
                  speechSynthesisSupported={speechSupported.synthesis}
                  onConfirm={confirmAction}
                  onCancel={cancelAction}
                  onSpeak={(text) => {
                    void unlockMobileAudio()
                    setHasUserInteracted(true)
                    void speakAnswer(text)
                  }}
                />
              ))
          )}
          {busy && (
            <div className="flex items-center gap-2 px-1 text-xs text-[var(--agent-muted)]" role="status">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--agent-primary)]" aria-hidden />
              Exécution en cours…
            </div>
          )}
        </div>
      )}

      {!bookOpen && !showEmptyState && (
        <>
          <AgentQuickActions suggestions={suggestions} disabled={busy} onSelect={(s) => void sendMessage(s)} variant="scroll" />
          <AgentQuickActions suggestions={suggestions} disabled={busy} onSelect={(s) => void sendMessage(s)} variant="chips" />
        </>
      )}

      {voiceError && (
        <p className="border-t border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
          {voiceError}
        </p>
      )}

      <AgentComposer
        input={input}
        busy={busy}
        isListening={isListening}
        speechRecognitionSupported={speechSupported.recognition}
        attachments={attachments}
        onInputChange={setInput}
        onSubmit={() => void sendMessage(input, attachments)}
        onVoice={() => void handleVoiceInput()}
        onAttachFiles={(files) => void handleAttachFiles(files)}
        onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((f) => f.id !== id))}
        inputRef={inputRef}
      />
    </AgentShell>
  )

  const fabClassName = cn(
    "agent-fab-trigger relative flex items-center justify-center rounded-full",
    "bg-white shadow-[0_8px_28px_rgba(29,111,255,0.32)]",
    "ring-2 ring-[#1D6FFF]/30 transition hover:ring-[#1D6FFF]/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1D6FFF]/40",
  )

  const fabContent = (
    <>
      <AgentIALogo size={40} variant="circle" priority tone="light" className="pointer-events-none" />
      {pendingBadge && (
        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white" />
      )}
    </>
  )

  const fabButton =
    !isPageVariant && !open ? (
      portal === "admin" ? (
        <Link
          href="/admin/agent"
          aria-label="Agent IA BotoSchool"
          title="Agent IA BotoSchool"
          className={fabClassName}
        >
          {fabContent}
        </Link>
      ) : (
        <button
          type="button"
          aria-label="Agent IA BotoSchool"
          title="Agent IA BotoSchool"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={openCompanion}
          className={fabClassName}
        >
          {fabContent}
        </button>
      )
    ) : null

  const fabPanel =
    open && !isPageVariant ? (
      <>
        <button
          type="button"
          aria-label="Fermer l'agent"
          className="agent-panel-backdrop"
          onClick={() => {
            setBookOpen(false)
            setOpen(false)
          }}
        />
        {chatPanel}
      </>
    ) : null

  if (isPageVariant) {
    return chatPanel
  }

  if (!mounted) return null

  return (
    <>
      {fabButton && createPortal(fabButton, document.body)}
      {fabPanel && createPortal(fabPanel, document.body)}
    </>
  )
}

export type { AgentLocale }
