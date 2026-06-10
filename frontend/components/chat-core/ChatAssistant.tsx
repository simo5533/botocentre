"use client"

import type React from "react"
import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { Maximize2, X, Send, Loader2, Mic, MicOff, Volume2, VolumeX } from "lucide-react"
import { ChatMessageItem } from "./ChatMessageItem"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  listenToSpeech,
  stopSpeechRecognition,
  speakText,
  stopSpeechSynthesis,
  getBestFrenchVoice,
} from "@/lib/voice-utils"

type LocalMessage = {
  id: string
  sender: "user" | "assistant"
  text: string
}

type ChatAssistantProps = {
  isFullscreen?: boolean
  onOpenFullscreen?: () => void
  onCloseFullscreen?: () => void
}

export function ChatAssistant({
  isFullscreen = false,
  onOpenFullscreen,
  onCloseFullscreen,
}: ChatAssistantProps) {
  const { student } = useAuth()
  const [messages, setMessages] = useState<LocalMessage[]>(() => [])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>(() => [])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [hasUserInteracted, setHasUserInteracted] = useState(false)
  const [speechSupported, setSpeechSupported] = useState({
    recognition: false,
    synthesis: false,
  })
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Check speech support on mount
  useEffect(() => {
    setSpeechSupported({
      recognition: isSpeechRecognitionSupported(),
      synthesis: isSpeechSynthesisSupported(),
    })
  }, [])

  // Load suggestions and history on mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const suggestionsRes = await fetch("/api/chat/suggestions", {
          credentials: 'include',
        })
        if (suggestionsRes.ok) {
          const response = await suggestionsRes.json() as 
            | { success: true; data: { suggestions: string[] }; timestamp?: string }
            | { suggestions: string[] }
          
          const suggestionsData = 'data' in response && response.data?.suggestions 
            ? response.data.suggestions 
            : 'suggestions' in response 
              ? response.suggestions 
              : []
          
          setSuggestions(Array.isArray(suggestionsData) ? suggestionsData : [])
        }
      } catch (err) {
        console.error("Erreur lors du chargement des suggestions:", err)
      }

      if (student && !historyLoaded) {
        try {
          const historyRes = await fetch(`/api/chat/history`, {
            credentials: 'include',
          })
          if (historyRes.ok) {
            const historyData = (await historyRes.json()) as {
              messages: Array<{
                id: number
                sender: "user" | "assistant"
                text: string
                createdAt: string
              }>
            }

            if (historyData.messages && historyData.messages.length > 0) {
              const historyMessages: LocalMessage[] = historyData.messages.map((msg) => ({
                id: `history-${msg.id}`,
                sender: msg.sender,
                text: msg.text,
              }))
              setMessages(historyMessages)
            } else {
              const name = student.firstName || ""
              setMessages([
                {
                  id: "welcome",
                  sender: "assistant",
                  text: name
                    ? `Bonjour ${name} 👋 Je suis votre assistant BoToSchool. Je peux vous expliquer **comment utiliser le portail** (notes, absences, attestations, orientation…) et répondre à vos questions scolarité. Demandez par exemple : « Comment télécharger mon attestation ? » ou « Où voir mes notes ? »`
                    : "Bonjour 👋 Je suis votre assistant BoToSchool. Je vous guide sur le portail (menu, étapes, attestations, notes…) et la scolarité. Exemple : « Comment ça marche ? » ou « Où sont mes absences ? »",
                },
              ])
            }
          } else {
            const name = student.firstName || ""
            setMessages([
              {
                id: "welcome",
                sender: "assistant",
                text: name
                  ? `Bonjour ${name} 👋 Je suis votre assistant BoToSchool. Je vous explique **comment utiliser le portail** (notes, absences, attestations…) et je réponds à vos questions. Ex. : « Où voir mes notes ? »`
                  : "Bonjour 👋 Assistant BoToSchool : je vous guide sur le site et la scolarité. Demandez « Comment ça marche ? » ou une rubrique précise.",
              },
            ])
          }
        } catch (err) {
          console.error("Erreur lors du chargement de l'historique:", err)
          const name = student.firstName || ""
          setMessages([
            {
              id: "welcome",
              sender: "assistant",
              text: name
                ? `Bonjour ${name} 👋 Je suis votre assistant BoToSchool. Je vous explique **comment utiliser le portail** (notes, absences, attestations…) et je réponds à vos questions. Ex. : « Où voir mes notes ? »`
                : "Bonjour 👋 Assistant BoToSchool : je vous guide sur le site et la scolarité. Demandez « Comment ça marche ? » ou une rubrique précise.",
            },
          ])
        }
        setHistoryLoaded(true)
      } else if (!student && (!messages || messages.length === 0)) {
        setMessages([
          {
            id: "welcome",
            sender: "assistant",
            text: "Bonjour 👋 Assistant BoToSchool : je vous guide sur le site et la scolarité. Demandez « Comment ça marche ? » ou une rubrique précise.",
          },
        ])
        setHistoryLoaded(true)
      }
    }

    loadInitialData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student])

  // Auto-scroll to latest message
  const prevMessagesLengthRef = useRef(messages.length)
  useEffect(() => {
    if (messages.length > prevMessagesLengthRef.current || (isLoading && messagesEndRef.current)) {
      if (messagesEndRef.current) {
        requestAnimationFrame(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
        })
      }
      prevMessagesLengthRef.current = messages.length
    }
  }, [messages.length, isLoading])

  // Handle sending a message (memoized to prevent unnecessary re-renders)
  const handleSend = useCallback(async (forcedQuestion?: string) => {
    const question = (forcedQuestion ?? input).trim()
    if (!question) return

    if (!student) {
      setError("Veuillez vous connecter pour utiliser l'assistant.")
      return
    }

    const userMsg: LocalMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: question,
    }

    setMessages((prev) => [...(prev || []), userMsg])
    if (!forcedQuestion) setInput("")
    setIsLoading(true)
    setError(null)

    try {
      // Enhanced fetch with timeout and better error handling
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 45000) // 45 seconds timeout
      
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: JSON.stringify({ question }),
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)

      type ApiResponse = 
        | { success: true; data: { answer: string }; timestamp?: string }
        | { success: false; error: string; code?: string; timestamp?: string }
        | { answer: string }
      
      let apiResponse: ApiResponse | null = null
      try {
        apiResponse = await res.json() as ApiResponse
      } catch (parseError) {
        console.error("CHAT FETCH ERROR: Failed to parse JSON response", parseError)
        apiResponse = null
      }

      if (!res.ok) {
        const message =
          (apiResponse && 'error' in apiResponse ? apiResponse.error : null) ||
          "Une erreur est survenue côté serveur. Merci de réessayer plus tard."
        setError(message)
        setMessages((prev) => [
          ...(prev || []),
          {
            id: `assistant-error-${Date.now()}`,
            sender: "assistant",
            text: "Je rencontre un problème technique pour le moment. Merci de réessayer plus tard.",
          },
        ])
      } else {
        const answer = 
          (apiResponse && 'data' in apiResponse && apiResponse.data?.answer) ||
          (apiResponse && 'answer' in apiResponse && apiResponse.answer) || 
          "Je suis l'assistant du service scolarité. Je n'ai pas de réponse précise, mais vous pouvez contacter le service scolarité pour plus de détails."

        const trimmedAnswer = answer.trim()
        
        if (!trimmedAnswer) {
          throw new Error("Réponse vide du serveur")
        }

        const assistantMsg: LocalMessage = {
          id: `assistant-${Date.now()}`,
          sender: "assistant",
          text: trimmedAnswer,
        }
        setMessages((prev) => [...(prev || []), assistantMsg])
      }
    } catch (err) {
      console.error("CHAT FETCH ERROR", err)
      
      // Enhanced error messages based on error type
      let errorMessage = "Impossible de contacter le serveur. Vérifiez votre connexion internet."
      let assistantMessage = "Je n'arrive pas à joindre le serveur pour le moment. Merci de réessayer un peu plus tard."
      
      if (err instanceof Error) {
        if (err.name === "AbortError") {
          errorMessage = "La requête a pris trop de temps. L'assistant réfléchit peut-être à une réponse complexe."
          assistantMessage = "Je réfléchis à votre question, mais cela prend plus de temps que prévu. Pouvez-vous reformuler votre question de manière plus précise ?"
        } else if (err.message.includes("network") || err.message.includes("fetch")) {
          errorMessage = "Problème de connexion réseau. Vérifiez votre connexion internet."
          assistantMessage = "Je rencontre un problème de connexion. Vérifiez votre internet et réessayez."
        }
      }
      
      setError(errorMessage)
      setMessages((prev) => [
        ...(prev || []),
        {
          id: `assistant-network-${Date.now()}`,
          sender: "assistant",
          text: assistantMessage,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }, [student, input])

  const handleSendMessage = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    const question = input.trim()
    if (question) {
      await handleSend()
    }
  }, [input, handleSend])

  const handleSuggestionClick = useCallback((question: string) => {
    if (isLoading) return
    handleSend(question)
  }, [isLoading, handleSend])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (!isLoading && input.trim()) {
        handleSend()
      }
    }
  }, [isLoading, input, handleSend])

  // Voice input handler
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

    try {
      const result = await listenToSpeech("fr-FR", (interimText) => {
        setInput(interimText)
      })
      
      setInput(result.transcript)
      setIsListening(false)
      
      // Auto-send if confidence is high enough
      if (result.confidence > 0.7 && result.transcript.trim()) {
        await handleSend(result.transcript)
      }
    } catch (err) {
      setIsListening(false)
      const errorMessage = err instanceof Error ? err.message : "Erreur lors de la reconnaissance vocale"
      setError(errorMessage)
    }
  }, [speechSupported.recognition, isListening, handleSend])

  // Voice output handler
  const handleVoiceOutput = useCallback(async (text: string) => {
    if (!speechSupported.synthesis || !voiceEnabled) {
      // Arrêter immédiatement si la voix est désactivée
      stopSpeechSynthesis()
      return
    }

    try {
      const voice = getBestFrenchVoice()
      await speakText(text, {
        lang: "fr-FR",
        rate: 0.9, // Légèrement plus lent pour une meilleure compréhension
        pitch: 1.0,
        volume: 1.0,
        voice: voice || undefined,
      })
    } catch (err) {
      // Ignorer les erreurs "interrupted" et "not-allowed" car ce sont des comportements normaux
      const errorMessage = err instanceof Error ? err.message : String(err)
      if (!errorMessage.includes("interrupted") && !errorMessage.includes("not-allowed")) {
        console.error("Erreur lors de la synthèse vocale:", err)
      }
    }
  }, [speechSupported.synthesis, voiceEnabled])

  // Handler pour toggle mute - arrête immédiatement la lecture
  const handleToggleVoice = useCallback(() => {
    const newVoiceEnabled = !voiceEnabled
    setVoiceEnabled(newVoiceEnabled)
    
    // Si on désactive la voix, arrêter immédiatement toute lecture en cours
    if (!newVoiceEnabled) {
      stopSpeechSynthesis()
    }
  }, [voiceEnabled])

  // Track user interaction for speech synthesis
  useEffect(() => {
    const handleUserInteraction = () => {
      setHasUserInteracted(true)
    }

    // Écouter les interactions utilisateur (clic, touche, etc.)
    window.addEventListener("click", handleUserInteraction, { once: true })
    window.addEventListener("keydown", handleUserInteraction, { once: true })
    window.addEventListener("touchstart", handleUserInteraction, { once: true })

    return () => {
      window.removeEventListener("click", handleUserInteraction)
      window.removeEventListener("keydown", handleUserInteraction)
      window.removeEventListener("touchstart", handleUserInteraction)
    }
  }, [])

  // Auto-speak assistant responses (seulement après interaction utilisateur)
  useEffect(() => {
    // Ne déclencher la synthèse automatique que si l'utilisateur a interagi avec la page
    // et que la voix est activée
    if (messages.length > 0 && voiceEnabled && speechSupported.synthesis && hasUserInteracted) {
      const lastMessage = messages[messages.length - 1]
      if (lastMessage.sender === "assistant" && !isLoading) {
        // Vérifier à nouveau voiceEnabled avant de lancer (au cas où il change pendant le délai)
        const timer = setTimeout(() => {
          if (voiceEnabled) {
            handleVoiceOutput(lastMessage.text)
          }
        }, 500)
        return () => {
          clearTimeout(timer)
          // Arrêter la synthèse si le composant se démonte ou si voiceEnabled change
          if (!voiceEnabled) {
            stopSpeechSynthesis()
          }
        }
      }
    } else if (!voiceEnabled) {
      // Si la voix est désactivée, arrêter toute lecture en cours
      stopSpeechSynthesis()
    }
    return undefined
  }, [messages, voiceEnabled, speechSupported.synthesis, isLoading, hasUserInteracted, handleVoiceOutput])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSpeechRecognition()
      stopSpeechSynthesis()
    }
  }, [])

  const displayedSuggestions = useMemo(() => {
    return (suggestions || []).slice(0, 4)
  }, [suggestions])

  // Normal mode (embedded in dashboard)
  if (!isFullscreen) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="portal-feather-card-no-feather portal-mobile-chat flex h-[min(520px,72vh)] flex-col border-blue-200/50 shadow-lg sm:h-[500px]">
          {/* Header */}
          <CardHeader className="flex flex-row items-center justify-between border-b border-blue-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <CardTitle className="text-lg font-bold text-slate-900">
                Assistant Scolarité
              </CardTitle>
            </div>
              <div className="flex items-center gap-2">
                {speechSupported.synthesis && (
                  <Button
                    onClick={handleToggleVoice}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    title={voiceEnabled ? "Désactiver la voix" : "Activer la voix"}
                  >
                    {voiceEnabled ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <VolumeX className="w-4 h-4" />
                    )}
                  </Button>
                )}
            <Button
              onClick={onOpenFullscreen}
              variant="ghost"
              size="icon"
              className="h-8 w-8"
            >
              <Maximize2 className="w-4 h-4" />
            </Button>
              </div>
          </CardHeader>

          {/* Messages Area */}
          <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            <AnimatePresence>
              {(messages || []).map((msg, idx) => (
                <ChatMessageItem key={msg.id} message={msg} index={idx} />
              ))}
            </AnimatePresence>

            {/* Typing Indicator - Enhanced UX */}
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex gap-2"
              >
                <div className="bg-white border border-blue-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ y: [0, -6, 0], scale: [1, 1.2, 1] }}
                          transition={{ 
                            repeat: Number.POSITIVE_INFINITY, 
                            duration: 0.8, 
                            delay: i * 0.15,
                            ease: "easeInOut"
                          }}
                          className="w-2.5 h-2.5 bg-blue-500 rounded-full"
                        />
                      ))}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-blue-700">L'assistant réfléchit...</span>
                      <span className="text-[10px] text-slate-400">Analyse en cours</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </CardContent>

          {/* Suggestions — uniquement à l'accueil, pour ne pas masquer les réponses */}
          {displayedSuggestions.length > 0 && messages.length === 0 && !isLoading && (
            <div className="px-4 py-3 border-t border-blue-100 bg-blue-50/50">
              <p className="text-xs font-semibold text-slate-600 mb-2">Questions rapides :</p>
              <div className="flex flex-wrap gap-2">
                {displayedSuggestions.map((suggestion, idx) => (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSuggestionClick(suggestion)}
                    disabled={isLoading}
                    className="portal-mobile-chip max-w-full text-left disabled:opacity-50"
                  >
                    {suggestion}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="px-4 py-2 bg-red-50 border-t border-red-100">
              <p className="text-xs text-red-600">{error}</p>
            </div>
          )}

          {/* Input Area */}
          <form 
            onSubmit={handleSendMessage} 
            className="p-4 border-t border-blue-100 bg-white"
          >
            <div className="flex gap-2 items-end">
              {speechSupported.recognition && (
                <Button
                  type="button"
                  onClick={handleVoiceInput}
                  disabled={isLoading}
                  variant={isListening ? "destructive" : "outline"}
                  className="h-11 px-4"
                  title={isListening ? "Arrêter l'écoute" : "Parler"}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4 animate-pulse" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </Button>
              )}
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  if (textareaRef.current) {
                    textareaRef.current.style.height = 'auto'
                    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? "Écoute en cours..." : "Posez votre question..."}
                disabled={isLoading || isListening}
                autoComplete="off"
                rows={1}
                className="flex-1 rounded-lg border border-blue-200 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all resize-none max-h-[120px] overflow-y-auto min-h-[44px] bg-white"
              />
              <Button
                type="submit"
                disabled={isLoading || !input.trim() || isListening}
                className="h-11 px-4"
                variant="default"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
            {isListening && (
              <div className="mt-2 flex items-center gap-2 text-xs text-blue-600">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <span>Écoute en cours... Parlez maintenant</span>
              </div>
            )}
          </form>
        </Card>
      </motion.div>
    )
  }

  // Fullscreen mode
  return (
    <AnimatePresence>
      {isFullscreen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onCloseFullscreen?.()
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-5xl h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fullscreen Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-blue-100 bg-blue-50/50">
              <div className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
                <CardTitle className="text-xl font-bold text-slate-900">
                  Assistant Scolarité
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {speechSupported.synthesis && (
                  <Button
                    onClick={handleToggleVoice}
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    title={voiceEnabled ? "Désactiver la voix" : "Activer la voix"}
                  >
                    {voiceEnabled ? (
                      <Volume2 className="w-5 h-5" />
                    ) : (
                      <VolumeX className="w-5 h-5" />
                    )}
                  </Button>
                )}
              <Button
                onClick={onCloseFullscreen}
                variant="ghost"
                size="icon"
                className="h-9 w-9"
              >
                <X className="w-5 h-5" />
              </Button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0 bg-gradient-to-b from-white to-blue-50/20">
              <AnimatePresence>
                {(messages || []).map((msg, idx) => (
                  <ChatMessageItem key={msg.id} message={msg} index={idx} />
                ))}
              </AnimatePresence>

              {/* Typing Indicator - Enhanced UX */}
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex gap-2"
                >
                  <div className="bg-white border border-blue-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <motion.div
                            key={i}
                            animate={{ y: [0, -6, 0], scale: [1, 1.2, 1] }}
                            transition={{ 
                              repeat: Number.POSITIVE_INFINITY, 
                              duration: 0.8, 
                              delay: i * 0.15,
                              ease: "easeInOut"
                            }}
                            className="w-2.5 h-2.5 bg-blue-500 rounded-full"
                          />
                        ))}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-blue-700">L'assistant réfléchit...</span>
                        <span className="text-[10px] text-slate-400">Analyse en cours</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions */}
            {displayedSuggestions.length > 0 && messages.length === 0 && !isLoading && (
              <div className="px-6 py-3 border-t border-blue-100 bg-blue-50/50">
                <p className="text-xs font-semibold text-slate-600 mb-2">Questions rapides :</p>
                <div className="flex flex-wrap gap-2">
                  {displayedSuggestions.map((suggestion, idx) => (
                    <motion.button
                      key={idx}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleSuggestionClick(suggestion)}
                      disabled={isLoading}
                      className="portal-mobile-chip max-w-full text-left disabled:opacity-50"
                    >
                      {suggestion}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {/* Error message */}
            {error && (
              <div className="px-6 py-2 bg-red-50 border-t border-red-100">
                <p className="text-xs text-red-600">{error}</p>
              </div>
            )}

            {/* Input Area */}
            <form 
              onSubmit={handleSendMessage} 
              className="p-6 border-t border-blue-100 bg-white"
            >
              <div className="flex gap-3 items-end">
                {speechSupported.recognition && (
                  <Button
                    type="button"
                    onClick={handleVoiceInput}
                    disabled={isLoading}
                    variant={isListening ? "destructive" : "outline"}
                    className="h-12 px-4"
                    title={isListening ? "Arrêter l'écoute" : "Parler"}
                  >
                    {isListening ? (
                      <MicOff className="w-5 h-5 animate-pulse" />
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </Button>
                )}
                <textarea
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value)
                    if (e.currentTarget) {
                      e.currentTarget.style.height = 'auto'
                      e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 120)}px`
                    }
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={isListening ? "Écoute en cours..." : "Posez votre question..."}
                  disabled={isLoading || isListening}
                  autoComplete="off"
                  rows={1}
                  className="flex-1 rounded-lg border border-blue-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all resize-none max-h-[120px] overflow-y-auto min-h-[44px] bg-white"
                />
                <Button
                  type="submit"
                  disabled={isLoading || !input.trim() || isListening}
                  className="h-12 px-6"
                  variant="default"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Send className="w-4 h-4 mr-2" />
                  )}
                  Envoyer
                </Button>
              </div>
              {isListening && (
                <div className="mt-3 flex items-center gap-2 text-sm text-blue-600">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
                  <span>Écoute en cours... Parlez maintenant</span>
                </div>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
