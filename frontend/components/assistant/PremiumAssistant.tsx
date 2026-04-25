/**
 * Premium Assistant Component
 * 
 * Main component for the premium AI assistant experience
 * Integrates: Chat, Voice, Streaming, Tool Calling, Citations
 */

"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { VoiceOrb, type VoiceState } from "./VoiceOrb"
import { ChatBubble } from "./ChatBubble"
import { GlassCard } from "./GlassCard"
import { QuickSuggestions } from "./QuickSuggestions"
import { 
  Mic, 
  Send, 
  Loader2, 
  Volume2, 
  VolumeX,
  Sparkles,
  Trash2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  listenToSpeech,
  stopSpeechRecognition,
  speakText,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  getBestFrenchVoice,
} from "@/lib/voice-utils"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  isStreaming?: boolean
  error?: string
}

export function PremiumAssistant() {
  const { student } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [voiceState, setVoiceState] = useState<VoiceState>("idle")
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [autoSpeak, setAutoSpeak] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [speechSupported, setSpeechSupported] = useState({
    recognition: false,
    synthesis: false,
  })
  const [isOnline, setIsOnline] = useState(true)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Check speech support and online status
  useEffect(() => {
    setSpeechSupported({
      recognition: isSpeechRecognitionSupported(),
      synthesis: isSpeechSynthesisSupported(),
    })
    
    setIsOnline(navigator.onLine)
    window.addEventListener("online", () => setIsOnline(true))
    window.addEventListener("offline", () => setIsOnline(false))
    
    return () => {
      window.removeEventListener("online", () => setIsOnline(true))
      window.removeEventListener("offline", () => setIsOnline(false))
    }
  }, [])

  // Load suggestions and history on mount
  useEffect(() => {
    const loadInitialData = async () => {
      // Load suggestions
      try {
        const suggestionsRes = await fetch("/api/chat/suggestions", {
          credentials: "include",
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

      // Load history if student is logged in
      if (student && !historyLoaded) {
        try {
          const historyRes = await fetch("/api/chat/history", {
            credentials: "include",
          })
          if (historyRes.ok) {
            const historyData = (await historyRes.json()) as {
              messages?: Array<{
                id: number
                sender: "USER" | "ASSISTANT"
                text: string
                createdAt: string
              }>
            }
            
            if (historyData.messages && Array.isArray(historyData.messages)) {
              const loadedMessages: Message[] = historyData.messages.map((msg) => ({
                id: `msg-${msg.id}`,
                role: msg.sender === "USER" ? "user" : "assistant",
                content: msg.text,
                timestamp: new Date(msg.createdAt),
              }))
              setMessages(loadedMessages)
            }
          }
        } catch (err) {
          console.error("Erreur lors du chargement de l'historique:", err)
        }
        setHistoryLoaded(true)
      }
    }

    loadInitialData()
  }, [student, historyLoaded])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Handle voice input
  const handleStartListening = useCallback(async () => {
    if (!speechSupported.recognition || isListening) return

    try {
      setIsListening(true)
      setVoiceState("listening")
      setTranscript("")

      const result = await listenToSpeech("fr-FR", (interim) => {
        setTranscript(interim)
      })

      setTranscript(result.transcript)
      setInput(result.transcript)
      setVoiceState("idle")
      setIsListening(false)

      // Auto-send if transcript is long enough
      if (result.transcript.trim().length > 3) {
        setTimeout(() => {
          handleSend(result.transcript)
        }, 300)
      }
    } catch (error) {
      console.error("Voice recognition error:", error)
      setVoiceState("error")
      setIsListening(false)
      setTimeout(() => setVoiceState("idle"), 2000)
    }
  }, [speechSupported.recognition, isListening])

  const handleStopListening = useCallback(() => {
    stopSpeechRecognition()
    setIsListening(false)
    setVoiceState("idle")
  }, [])

  // Handle sending message
  const handleSend = useCallback(async (forcedInput?: string) => {
    const question = (forcedInput || input).trim()
    if (!question || isLoading || !student) return

    // Add user message
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: question,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)
    setVoiceState("thinking")

    // Add placeholder assistant message for streaming
    const assistantMessageId = `msg-${Date.now() + 1}`
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isStreaming: true,
    }

    setMessages((prev) => [...prev, assistantMessage])

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ question }),
      })

      if (!res.ok) {
        throw new Error("Erreur lors de l'envoi du message")
      }

      const data = await res.json()
      const answer = data.data?.answer || data.answer || "Désolé, je n'ai pas pu générer de réponse."

      // Simulate streaming for premium UX
      let currentText = ""
      const streamSpeed = 20 // ms per character
      
      for (let i = 0; i <= answer.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, streamSpeed))
        currentText = answer.slice(0, i)
        
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? { 
                  ...msg, 
                  content: currentText, 
                  isStreaming: i < answer.length 
                }
              : msg
          )
        )
      }

      // Auto-speak if enabled
      if (autoSpeak && speechSupported.synthesis) {
        setVoiceState("speaking")
        const voice = getBestFrenchVoice()
        await speakText(answer, { lang: "fr-FR", voice: voice || undefined })
        setVoiceState("idle")
      } else {
        setVoiceState("idle")
      }
    } catch (error) {
      console.error("Chat error:", error)
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? {
                ...msg,
                error: "Erreur lors de la communication avec l'assistant.",
                isStreaming: false,
              }
            : msg
        )
      )
      setVoiceState("error")
      setTimeout(() => setVoiceState("idle"), 2000)
    } finally {
      setIsLoading(false)
    }
  }, [input, isLoading, student, autoSpeak, speechSupported.synthesis])

  // Handle regenerate
  const handleRegenerate = useCallback((messageId: string) => {
    const message = messages.find((m) => m.id === messageId)
    if (message?.role === "user") {
      handleSend(message.content)
    }
  }, [messages, handleSend])

  // Handle clear conversation
  const handleClearConversation = useCallback(() => {
    if (confirm("Voulez-vous effacer cette conversation ?")) {
      setMessages([])
      setInput("")
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault()
        handleSend()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleSend])

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Veuillez vous connecter pour utiliser l'assistant.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 glass border-b border-blue-200/50"
      >
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-blue-600" />
            <div>
              <h1 className="portal-title">Assistant IA</h1>
              <p className="text-sm text-slate-600">
                Bonjour {student.firstName} 👋
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Online status */}
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs",
              isOnline 
                ? "bg-blue-100 text-blue-700" 
                : "bg-red-100 text-red-700"
            )}>
              <div className={cn(
                "w-2 h-2 rounded-full",
                isOnline ? "bg-blue-500" : "bg-red-500"
              )} />
              {isOnline ? "En ligne" : "Hors ligne"}
            </div>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClearConversation}
              aria-label="Effacer la conversation"
              disabled={messages.length === 0}
            >
              <Trash2 className="w-5 h-5 text-slate-400" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setAutoSpeak(!autoSpeak)}
              aria-label={autoSpeak ? "Désactiver la lecture vocale" : "Activer la lecture vocale"}
            >
              {autoSpeak ? (
                <Volume2 className="w-5 h-5 text-blue-600" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
            </Button>
          </div>
        </div>
      </motion.header>

      {/* Main content */}
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Voice Orb */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1 flex flex-col items-center justify-center"
          >
            <GlassCard variant="premium" className="w-full p-8">
              <VoiceOrb
                state={!isOnline ? "offline" : voiceState}
                size="xl"
                className="mb-6"
              />
              
              {/* Voice controls */}
              {speechSupported.recognition && (
                <div className="flex flex-col items-center gap-4">
                  {isListening ? (
                    <Button
                      onClick={handleStopListening}
                      className="w-full bg-red-500 hover:bg-red-600"
                      size="lg"
                    >
                      <Mic className="w-5 h-5 mr-2" />
                      Arrêter l'écoute
                    </Button>
                  ) : (
                    <Button
                      onClick={handleStartListening}
                      disabled={!isOnline || isLoading}
                      className="w-full btn-holographic"
                      size="lg"
                    >
                      <Mic className="w-5 h-5 mr-2" />
                      Parler
                    </Button>
                  )}
                  
                  {transcript && (
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-sm text-slate-600 text-center italic"
                    >
                      "{transcript}"
                    </motion.p>
                  )}
                </div>
              )}
            </GlassCard>
          </motion.div>

          {/* Right: Chat */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2"
          >
            <GlassCard variant="premium" className="h-[calc(100vh-12rem)] flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <Sparkles className="w-16 h-16 text-blue-400 mb-4" />
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">
                      Comment puis-je vous aider ?
                    </h2>
                    <p className="text-slate-600 max-w-md mb-6">
                      Posez-moi une question ou utilisez le bouton "Parler" pour une interaction vocale.
                    </p>
                    
                    {/* Quick suggestions */}
                    <QuickSuggestions
                      suggestions={suggestions}
                      onSelect={handleSend}
                      disabled={isLoading || !isOnline}
                      className="max-w-2xl"
                    />
                  </div>
                ) : (
                  <>
                    <AnimatePresence>
                      {messages.map((message) => (
                        <ChatBubble
                          key={message.id}
                          message={message.content}
                          role={message.role}
                          timestamp={message.timestamp}
                          isStreaming={message.isStreaming}
                          error={message.error}
                          onRegenerate={() => handleRegenerate(message.id)}
                        />
                      ))}
                    </AnimatePresence>
                    
                    {/* Show suggestions after messages if conversation is short */}
                    {messages.length > 0 && messages.length < 4 && suggestions.length > 0 && !isLoading && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 pt-6 border-t border-blue-200/50"
                      >
                        <QuickSuggestions
                          suggestions={suggestions}
                          onSelect={handleSend}
                          disabled={isLoading || !isOnline}
                        />
                      </motion.div>
                    )}
                    
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Input */}
              <div className="border-t border-blue-200/50 p-4">
                <div className="flex gap-2">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        handleSend()
                      }
                    }}
                    placeholder="Tapez votre message..."
                    className="flex-1 min-h-[60px] max-h-[200px] px-4 py-3 rounded-xl border border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 outline-none resize-none"
                    disabled={isLoading || !isOnline}
                  />
                  <Button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || isLoading || !isOnline}
                    className="btn-holographic"
                    size="lg"
                  >
                    {isLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-slate-500 mt-2 text-center">
                  Appuyez sur Entrée pour envoyer, Shift+Entrée pour une nouvelle ligne
                </p>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

