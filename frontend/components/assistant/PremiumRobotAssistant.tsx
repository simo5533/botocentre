/**
 * Premium Robot Assistant Component
 * 
 * New dark purple neon theme with organized 3-panel layout
 * Replaces the old green theme RobotAssistant
 */

"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { AssistantLayout } from "./layout/AssistantLayout"
import { AssistantSidebar } from "./layout/AssistantSidebar"
import { AssistantMainPanel } from "./layout/AssistantMainPanel"
import { AssistantRightPanel } from "./layout/AssistantRightPanel"
import { ChatBubble } from "./ChatBubble"
import { QuickSuggestions } from "./QuickSuggestions"
import { Composer } from "./chat/Composer"
import type { VoiceState } from "./VoiceOrb"
import type { AssistantMode } from "./ModeToggle"
import { useClickToTalk } from "@/hooks/useClickToTalk"
import { isSpeechSynthesisSupported } from "@/lib/voice-utils"
import { getTTSControls } from "@/lib/voice/tts-controls"
import { useToast } from "@/components/ui/use-toast"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  isStreaming?: boolean
  error?: string
}

export function PremiumRobotAssistant() {
  const { student } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [mode, setMode] = useState<AssistantMode>("text")
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [autoSpeak, setAutoSpeak] = useState(false)
  const [autoSend, setAutoSend] = useState(() => {
    const saved = localStorage.getItem("assistant:autoSend")
    return saved === "true"
  })

  const { toast } = useToast()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const ttsControls = useMemo(() => getTTSControls(), [])

  // Click-to-talk hook
  const clickToTalk = useClickToTalk({
    autoSend: autoSend && mode !== "text",
    voiceReplyEnabled: autoSpeak && mode === "voice-voice",
    onTranscript: (text) => {
      handleSend(text)
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      })
    },
  })

  // Map voice controller state to VoiceState for orb
  const mapToVoiceState = (state: typeof clickToTalk.state): VoiceState => {
    switch (state) {
      case "recording":
        return "listening"
      case "processing":
        return "thinking"
      case "thinking":
        return "thinking"
      case "speaking":
        return "speaking"
      case "error":
        return "error"
      case "offline":
        return "offline"
      default:
        return "idle"
    }
  }

  const voiceState = mapToVoiceState(clickToTalk.state)

  // Check online status and load settings
  useEffect(() => {
    setIsOnline(navigator.onLine)
    window.addEventListener("online", () => setIsOnline(true))
    window.addEventListener("offline", () => setIsOnline(false))

    // Load settings from localStorage
    const savedAutoSend = localStorage.getItem("assistant:autoSend")
    const savedVoiceReply = localStorage.getItem("assistant:voiceReplyEnabled")
    if (savedAutoSend !== null) {
      setAutoSend(savedAutoSend === "true")
    }
    if (savedVoiceReply !== null) {
      setAutoSpeak(savedVoiceReply === "true")
    }

    return () => {
      window.removeEventListener("online", () => setIsOnline(true))
      window.removeEventListener("offline", () => setIsOnline(false))
      ttsControls.stop()
    }
  }, [ttsControls])

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem("assistant:autoSend", String(autoSend))
  }, [autoSend])

  useEffect(() => {
    localStorage.setItem("assistant:voiceReplyEnabled", String(autoSpeak))
  }, [autoSpeak])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Load suggestions and history
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const suggestionsRes = await fetch("/api/chat/suggestions", {
          credentials: "include",
        })
        if (suggestionsRes.ok) {
          const response = await suggestionsRes.json() as
            | { success: true; data: { suggestions: string[] } }
            | { suggestions: string[] }
          const suggestionsData =
            "data" in response && response.data?.suggestions
              ? response.data.suggestions
              : "suggestions" in response
                ? response.suggestions
                : []
          setSuggestions(Array.isArray(suggestionsData) ? suggestionsData : [])
        }
      } catch (err) {
        console.error("Erreur lors du chargement des suggestions:", err)
      }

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


  // Handle sending message
  const handleSend = useCallback(
    async (forcedInput?: string) => {
      const question = (forcedInput || input).trim()
      if (!question || isLoading || !student) return

      const userMessage: Message = {
        id: `msg-${Date.now()}`,
        role: "user",
        content: question,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, userMessage])
      setInput("")
      setIsLoading(true)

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

        // Simulate streaming
        let currentText = ""
        const streamSpeed = 20

        for (let i = 0; i <= answer.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, streamSpeed))
          currentText = answer.slice(0, i)

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? {
                    ...msg,
                    content: currentText,
                    isStreaming: i < answer.length,
                  }
                : msg
            )
          )
        }

        // Voice reply if mode is voice-voice
        if (mode === "voice-voice" && isSpeechSynthesisSupported() && autoSpeak) {
          await ttsControls.speak(answer, {
            lang: "fr-FR",
          })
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
      } finally {
        setIsLoading(false)
      }
    },
    [
      input,
      isLoading,
      student,
      mode,
      ttsControls,
      autoSpeak,
    ]
  )

  // Handle regenerate
  const handleRegenerate = useCallback(
    (messageId: string) => {
      const message = messages.find((m) => m.id === messageId)
      if (message?.role === "user") {
        handleSend(message.content)
      }
    },
    [messages, handleSend]
  )

  if (!student) {
    return (
      <div className="assistant-theme min-h-screen flex items-center justify-center">
        <p className="assistant-text-primary">Veuillez vous connecter pour utiliser l'assistant.</p>
      </div>
    )
  }

  return (
    <AssistantLayout>
      <div className="hidden lg:block w-80 flex-shrink-0">
        <AssistantSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <AssistantMainPanel
          conversationTitle="Nouvelle conversation"
          isOnline={isOnline}
          mode={mode}
          onModeChange={setMode}
        >
          <div className="assistant-glass-elevated h-full flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mb-6"
                  >
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-700 shadow-[0_0_20px_rgba(37,99,235,0.35)]">
                      <span className="text-4xl">🤖</span>
                    </div>
                  </motion.div>
                  <h2 className="assistant-text-primary text-2xl font-bold mb-2">
                    Comment puis-je vous aider ?
                  </h2>
                  <p className="assistant-text-muted max-w-md mb-6">
                    {mode === "text"
                      ? "Tapez votre question ci-dessous"
                      : mode === "voice-text"
                        ? "Cliquez sur 'Parler' pour commencer"
                        : "Cliquez sur 'Parler' pour une conversation vocale"}
                  </p>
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
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Composer */}
            {mode === "text" && (
              <Composer
                value={input}
                onChange={setInput}
                onSend={() => handleSend()}
                isLoading={isLoading}
                disabled={!isOnline}
              />
            )}
          </div>
        </AssistantMainPanel>
      </div>

      <div className="hidden xl:block w-96 flex-shrink-0">
        <AssistantRightPanel
          voiceState={voiceState}
          transcript={clickToTalk.transcript}
          editableTranscript={clickToTalk.editableTranscript}
          onToggleRecording={clickToTalk.toggleRecording}
          onStopRecording={clickToTalk.stopRecording}
          onStopSpeaking={clickToTalk.stopSpeaking}
          onSendTranscript={clickToTalk.sendTranscript}
          setEditableTranscript={clickToTalk.setEditableTranscript}
          autoSpeak={autoSpeak}
          onAutoSpeakToggle={setAutoSpeak}
          autoSend={autoSend}
          onAutoSendToggle={setAutoSend}
          voiceControllerState={clickToTalk.state}
          audioStream={clickToTalk.audioStream}
        />
      </div>
    </AssistantLayout>
  )
}

