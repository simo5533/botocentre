"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Loader2, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import { Button } from "@/frontend/components/ui/button"
import { stripMarkdownForSpeech } from "@/lib/chat-voice-helpers"
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  listenToSpeech,
  stopSpeechRecognition,
} from "@/lib/voice-utils"
import { unlockMobileAudio, speakAssistantText, stopAssistantAudio, isMobileDevice, registerMobileAudioElement } from "@/lib/mobile-tts"
import { cn } from "@/lib/utils"

type ChatMessage = {
  id: string
  sender: "user" | "assistant"
  text: string
  pendingActionId?: string | null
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
  const [isListening, setIsListening] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [hasUserInteracted, setHasUserInteracted] = useState(false)
  const [speechSupported, setSpeechSupported] = useState({ recognition: false, synthesis: false })
  const [conversationId, setConversationId] = useState<string | undefined>()
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const lastSpokenIdRef = useRef<string | null>(null)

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
          text: "Bonjour ! Je suis l’**Agent IA**. Utilisez des **mots-clés simples** :\n• `ajoute Sara Benali sara@test.com`\n• `supprime Omar Laasri`\n• `montant Omar 2000 dh`\n• `liste élèves` · `impayés` · `stats`",
        },
      ])
    }
  }, [open, messages.length])

  const speakAnswer = useCallback(
    async (text: string) => {
      if (!voiceEnabled) return
      const plain = stripMarkdownForSpeech(text)
      if (!plain) return

      try {
        stopAssistantAudio()
        if (isMobileDevice()) {
          await unlockMobileAudio()
        }
        await speakAssistantText(plain)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (!msg.includes("interrupted") && !msg.includes("not-allowed")) {
          console.error("Erreur synthèse vocale admin:", err)
          if (isMobileDevice()) {
            setError(
              msg.startsWith("TTS_API_401") || msg.includes("OPENAI")
                ? "Voix indisponible (configuration serveur). Réponse affichée en texte."
                : "Impossible de lire la réponse. Vérifiez le volume du téléphone et réessayez.",
            )
          }
        }
      }
    },
    [voiceEnabled],
  )

  useEffect(() => {
    if (!open || loading || !voiceEnabled || !hasUserInteracted) return
    const last = messages[messages.length - 1]
    if (!last || last.sender !== "assistant" || last.id === "welcome") return
    if (lastSpokenIdRef.current === last.id) return

    lastSpokenIdRef.current = last.id
    const timer = setTimeout(() => {
      void speakAnswer(last.text)
    }, 400)
    return () => clearTimeout(timer)
  }, [messages, loading, open, voiceEnabled, hasUserInteracted, speakAnswer])

  const sendQuestion = useCallback(
    async (text: string) => {
      const q = text.trim()
      if (!q || loading) return

      stopAssistantAudio()
      await unlockMobileAudio()
      setHasUserInteracted(true)
      setError(null)
      setInput("")
      const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: "user", text: q }
      setMessages((prev) => [...prev, userMsg])
      setLoading(true)

      try {
        const res = await fetch("/api/agent/chat", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: q,
            conversationId,
            pathname: typeof window !== "undefined" ? window.location.pathname : "/admin/dashboard",
            pageModule: "dashboard",
            portal: "admin",
          }),
        })
        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Erreur assistant")
        }
        const payload = data.data as {
          message: string
          conversationId?: string
          pendingActionId?: string | null
          confirmationSummary?: string | null
        }
        if (payload.conversationId) setConversationId(payload.conversationId)
        const answer = payload.message
        const answerId = `a-${Date.now()}`
        setMessages((prev) => [
          ...prev,
          {
            id: answerId,
            sender: "assistant",
            text: payload.pendingActionId
              ? `${answer}${payload.confirmationSummary ? `\n\n${payload.confirmationSummary}` : ""}`
              : answer,
            pendingActionId: payload.pendingActionId ?? null,
          },
        ])
        lastSpokenIdRef.current = answerId
        if (voiceEnabled) {
          void speakAnswer(answer)
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur réseau")
      } finally {
        setLoading(false)
        textareaRef.current?.focus()
      }
    },
    [loading, conversationId, voiceEnabled, speakAnswer],
  )

  const confirmPending = useCallback(
    async (pendingActionId: string) => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch("/api/agent/confirm", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pendingActionId, portal: "admin" }),
        })
        const data = await res.json()
        const msgText = data?.success
          ? (data.data?.message as string) ||
            (data.data?.toolResult
              ? JSON.stringify(data.data.toolResult)
              : "Action confirmée.")
          : data?.error || "Confirmation refusée."
        setMessages((prev) => [
          ...prev,
          {
            id: `c-${Date.now()}`,
            sender: "assistant",
            text: msgText,
          },
        ])
      } catch {
        setError("Erreur réseau")
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const cancelPending = useCallback(async (pendingActionId: string) => {
    setLoading(true)
    try {
      await fetch("/api/agent/cancel", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingActionId, portal: "admin" }),
      })
      setMessages((prev) => [
        ...prev,
        { id: `x-${Date.now()}`, sender: "assistant", text: "Action annulée." },
      ])
    } finally {
      setLoading(false)
    }
  }, [])

  const handleVoiceInput = useCallback(async () => {
    if (!speechSupported.recognition) {
      setError("La reconnaissance vocale n'est pas supportée par votre navigateur")
      return
    }

    if (isListening) {
      stopSpeechRecognition()
      setIsListening(false)
      return
    }

    setIsListening(true)
    setError(null)
    stopAssistantAudio()
    await unlockMobileAudio()
    setHasUserInteracted(true)

    try {
      const result = await listenToSpeech("fr-FR", (interim) => {
        setInput(interim)
      })
      setInput(result.transcript)
      setIsListening(false)

      if (result.transcript.trim()) {
        if (result.confidence > 0.5) {
          await sendQuestion(result.transcript)
        }
      }
    } catch (err) {
      setIsListening(false)
      setError(err instanceof Error ? err.message : "Erreur lors de la reconnaissance vocale")
    }
  }, [speechSupported.recognition, isListening, sendQuestion])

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

  useEffect(() => {
    return () => {
      stopSpeechRecognition()
      stopAssistantAudio()
    }
  }, [])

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
          aria-label="Agent IA admin"
        >
          <audio
            ref={audioRef}
            preload="auto"
            playsInline
            className="pointer-events-none fixed h-0 w-0 opacity-0"
            aria-hidden
          />
          <div className="admin-data-card portal-feather-card-no-feather mt-3 flex max-h-[min(70vh,520px)] flex-col overflow-hidden rounded-2xl border border-blue-100/60">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-white px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="admin-ai-robot-icon scale-75 overflow-hidden bg-white">
                  <AgentIALogo size={36} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Agent IA</p>
                  <p className="text-xs text-slate-500">
                    Tâches → actions (confirmation pour les écritures)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {speechSupported.synthesis && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={handleToggleVoice}
                    title={voiceEnabled ? "Désactiver la voix" : "Activer la voix"}
                  >
                    {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </Button>
                )}
                {onClose && (
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onClose}>
                    <X className="h-4 w-4" />
                    <span className="sr-only">Fermer</span>
                  </Button>
                )}
              </div>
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
                    <div className="space-y-2">
                      <div className="space-y-1">{renderMarkdownLite(m.text)}</div>
                      {m.pendingActionId && (
                        <div className="flex gap-2 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={loading}
                            onClick={() => void cancelPending(m.pendingActionId!)}
                          >
                            Annuler
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={loading}
                            onClick={() => void confirmPending(m.pendingActionId!)}
                          >
                            Confirmer
                          </Button>
                        </div>
                      )}
                      {m.id !== "welcome" && voiceEnabled && speechSupported.synthesis && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 border-blue-200 bg-white text-blue-700"
                          onClick={async () => {
                            await unlockMobileAudio()
                            setHasUserInteracted(true)
                            void speakAnswer(m.text)
                          }}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          {isMobileDevice() ? "Appuyer pour écouter" : "Écouter"}
                        </Button>
                      )}
                    </div>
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

            {suggestions.length > 0 && messages.length === 0 && !loading && (
              <div className="border-t border-slate-100 px-3 py-2">
                <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Sparkles className="h-3 w-3" /> Suggestions
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {suggestions.slice(0, 4).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={async () => {
                        await unlockMobileAudio()
                        setHasUserInteracted(true)
                        void sendQuestion(s)
                      }}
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
                {speechSupported.recognition && (
                  <Button
                    type="button"
                    variant={isListening ? "destructive" : "outline"}
                    className="h-[44px] shrink-0 px-3"
                    onClick={() => void handleVoiceInput()}
                    disabled={loading}
                    title={isListening ? "Arrêter l'écoute" : "Parler"}
                  >
                    {isListening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
                  </Button>
                )}
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={isListening ? "Écoute en cours…" : "Ex. : ajoute Sara Benali sara@test.com"}
                  rows={2}
                  className="admin-filter-input min-h-[44px] flex-1 resize-none py-2.5"
                  disabled={loading || isListening}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      void sendQuestion(input)
                    }
                  }}
                />
                <Button
                  type="submit"
                  disabled={loading || isListening || !input.trim()}
                  className="shrink-0 self-end"
                >
                  <Send className="h-4 w-4" />
                  <span className="sr-only">Envoyer</span>
                </Button>
              </div>
              {isListening && (
                <p className="mt-2 flex items-center gap-2 text-xs text-blue-600">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-blue-500" />
                  Écoute en cours… parlez maintenant
                </p>
              )}
            </form>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
