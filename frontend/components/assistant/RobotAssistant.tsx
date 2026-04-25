/**
 * Robot Assistant Component
 * 
 * Premium robot voice assistant with 3 modes: Text, Voice→Text, Voice→Voice
 * Features: Robot avatar, orb with waveform, MediaRecorder, advanced TTS controls
 */

"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { RobotAvatar } from "./RobotAvatar"
import { VoiceOrb, type VoiceState } from "./VoiceOrb"
import { ChatBubble } from "./ChatBubble"
import { GlassCard } from "./GlassCard"
import { ModeToggle, type AssistantMode } from "./ModeToggle"
import { QuickSuggestions } from "./QuickSuggestions"
import {
  Mic,
  Send,
  Loader2,
  Sparkles,
  Trash2,
  Pause,
  Play,
  Square,
  Settings,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  listenToSpeech,
  stopSpeechRecognition,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
} from "@/lib/voice-utils"
import { AudioRecorder } from "@/lib/voice/audio-recorder"
import { getTTSControls } from "@/lib/voice/tts-controls"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  isStreaming?: boolean
  error?: string
}

export function RobotAssistant() {
  const { student } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [mode, setMode] = useState<AssistantMode>("text")
  const [voiceState, setVoiceState] = useState<VoiceState>("idle")
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [editableTranscript, setEditableTranscript] = useState("")
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [ttsSettingsOpen, setTtsSettingsOpen] = useState(false)
  const [ttsRate, setTtsRate] = useState(1)
  const [ttsPitch, setTtsPitch] = useState(1)
  const [ttsVolume, setTtsVolume] = useState(1)
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null)

  const [speechSupported, setSpeechSupported] = useState({
    recognition: false,
    synthesis: false,
  })

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const audioRecorderRef = useRef<AudioRecorder | null>(null)
  const audioStreamRef = useRef<MediaStream | null>(null)
  const ttsControls = useMemo(() => getTTSControls(), [])

  // Check speech support and online status
  useEffect(() => {
    setSpeechSupported({
      recognition: isSpeechRecognitionSupported(),
      synthesis: isSpeechSynthesisSupported(),
    })

    setIsOnline(navigator.onLine)
    window.addEventListener("online", () => setIsOnline(true))
    window.addEventListener("offline", () => setIsOnline(false))

    // Load voices for TTS
    if (isSpeechSynthesisSupported()) {
      const loadVoices = () => {
        const voices = ttsControls.getFrenchVoices()
        if (voices.length > 0 && !selectedVoice) {
          setSelectedVoice(voices[0])
        }
      }
      loadVoices()
      speechSynthesis.onvoiceschanged = loadVoices
    }

    return () => {
      window.removeEventListener("online", () => setIsOnline(true))
      window.removeEventListener("offline", () => setIsOnline(false))
      if (audioRecorderRef.current) {
        audioRecorderRef.current.stop().catch(console.error)
      }
      ttsControls.stop()
    }
  }, [ttsControls, selectedVoice])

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

  // Handle sending message (defined first for use in handleStartListening)
  const handleSendRef = useRef<((forcedInput?: string) => Promise<void>) | null>(null)

  // Handle sending message
  const handleSend = useCallback(
    async (forcedInput?: string) => {
      const question = (forcedInput || input || editableTranscript).trim()
      if (!question || isLoading || !student) return

      const userMessage: Message = {
        id: `msg-${Date.now()}`,
        role: "user",
        content: question,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, userMessage])
      setInput("")
      setEditableTranscript("")
      setTranscript("")
      setIsLoading(true)
      setVoiceState("thinking")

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
        if (mode === "voice-voice" && speechSupported.synthesis) {
          setVoiceState("speaking")
          await ttsControls.speak(answer, {
            lang: "fr-FR",
            rate: ttsRate,
            pitch: ttsPitch,
            volume: ttsVolume,
            voice: selectedVoice || undefined,
          })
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
    },
    [
      input,
      editableTranscript,
      isLoading,
      student,
      mode,
      speechSupported.synthesis,
      ttsControls,
      ttsRate,
      ttsPitch,
      ttsVolume,
      selectedVoice,
    ]
  )

  handleSendRef.current = handleSend

  // Handle push-to-talk
  const handleStartListening = useCallback(async () => {
    if (!speechSupported.recognition || isListening || !isOnline) return

    try {
      setIsListening(true)
      setVoiceState("listening")
      setTranscript("")
      setEditableTranscript("")

      // Start MediaRecorder for waveform
      const recorder = new AudioRecorder()
      audioRecorderRef.current = recorder
      const stream = await recorder.start()
      audioStreamRef.current = stream

      // Use Web Speech API for STT
      const result = await listenToSpeech("fr-FR", (interim) => {
        setTranscript(interim)
        setEditableTranscript(interim)
      })

      setTranscript(result.transcript)
      setEditableTranscript(result.transcript)
      setVoiceState("idle")
      setIsListening(false)

      // Stop recorder
      try {
        await recorder.stop()
      } catch (error) {
        console.error("Error stopping recorder:", error)
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop())
        audioStreamRef.current = null
      }

      // Auto-send if transcript is long enough
      if (result.transcript.trim().length > 3 && handleSendRef.current) {
        setTimeout(() => {
          handleSendRef.current?.(result.transcript)
        }, 300)
      }
    } catch (error) {
      console.error("Voice recognition error:", error)
      setVoiceState("error")
      setIsListening(false)
      if (audioRecorderRef.current) {
        try {
          await audioRecorderRef.current.stop()
        } catch (error) {
          console.error("Error stopping recorder:", error)
        }
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop())
        audioStreamRef.current = null
      }
      setTimeout(() => setVoiceState("idle"), 2000)
    }
  }, [speechSupported.recognition, isListening, isOnline])

  const handleStopListening = useCallback(async () => {
    stopSpeechRecognition()
    setIsListening(false)
    setVoiceState("idle")
    if (audioRecorderRef.current) {
      try {
        await audioRecorderRef.current.stop()
      } catch (error) {
        console.error("Error stopping recorder:", error)
      }
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop())
      audioStreamRef.current = null
    }
  }, [])

  // Update handleSendRef when handleSend changes
  useEffect(() => {
    handleSendRef.current = handleSend
  }, [handleSend])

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

  // Handle clear conversation
  const handleClearConversation = useCallback(() => {
    if (confirm("Voulez-vous effacer cette conversation ?")) {
      setMessages([])
      setInput("")
      setEditableTranscript("")
      setTranscript("")
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ttsControls.isSpeaking()) {
        ttsControls.stop()
        setVoiceState("idle")
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault()
        handleSend()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleSend, ttsControls])

  // Update TTS settings
  useEffect(() => {
    ttsControls.setRate(ttsRate)
    ttsControls.setPitch(ttsPitch)
    ttsControls.setVolume(ttsVolume)
    if (selectedVoice) {
      ttsControls.setVoice(selectedVoice)
    }
  }, [ttsRate, ttsPitch, ttsVolume, selectedVoice, ttsControls])

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Veuillez vous connecter pour utiliser l'assistant.</p>
      </div>
    )
  }

  const frenchVoices = ttsControls.getFrenchVoices()
  const currentVoiceState = !isOnline ? "offline" : voiceState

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
              <h1 className="portal-title">Assistant Robot</h1>
              <p className="text-sm text-slate-600">
                Bonjour {student.firstName} 👋
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Online status */}
            <div
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs",
                isOnline
                  ? "bg-blue-100 text-blue-700"
                  : "bg-red-100 text-red-700"
              )}
            >
              <div
                className={cn(
                  "w-2 h-2 rounded-full",
                  isOnline ? "bg-blue-500" : "bg-red-500"
                )}
              />
              {isOnline ? "En ligne" : "Hors ligne"}
            </div>

            {/* TTS Controls */}
            {mode === "voice-voice" && speechSupported.synthesis && (
              <>
                {ttsControls.isSpeaking() && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (ttsControls.isPaused()) {
                        ttsControls.resume()
                      } else {
                        ttsControls.pause()
                      }
                    }}
                    aria-label={ttsControls.isPaused() ? "Reprendre" : "Pause"}
                  >
                    {ttsControls.isPaused() ? (
                      <Play className="w-5 h-5 text-blue-600" />
                    ) : (
                      <Pause className="w-5 h-5 text-blue-600" />
                    )}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    ttsControls.stop()
                    setVoiceState("idle")
                  }}
                  disabled={!ttsControls.isSpeaking()}
                  aria-label="Arrêter la lecture"
                >
                  <Square className="w-5 h-5 text-slate-400" />
                </Button>
                <Dialog open={ttsSettingsOpen} onOpenChange={setTtsSettingsOpen}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Paramètres TTS">
                      <Settings className="w-5 h-5 text-slate-400" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Paramètres de lecture vocale</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div>
                        <Label>Vitesse: {ttsRate.toFixed(1)}x</Label>
                        <Slider
                          value={[ttsRate]}
                          onValueChange={([value]) => setTtsRate(value)}
                          min={0.5}
                          max={2}
                          step={0.1}
                        />
                      </div>
                      <div>
                        <Label>Hauteur: {ttsPitch.toFixed(1)}</Label>
                        <Slider
                          value={[ttsPitch]}
                          onValueChange={([value]) => setTtsPitch(value)}
                          min={0}
                          max={2}
                          step={0.1}
                        />
                      </div>
                      <div>
                        <Label>Volume: {Math.round(ttsVolume * 100)}%</Label>
                        <Slider
                          value={[ttsVolume]}
                          onValueChange={([value]) => setTtsVolume(value)}
                          min={0}
                          max={1}
                          step={0.1}
                        />
                      </div>
                      <div>
                        <Label>Voix</Label>
                        <Select
                          value={selectedVoice?.name || ""}
                          onValueChange={(value) => {
                            const voice = frenchVoices.find((v) => v.name === value)
                            if (voice) setSelectedVoice(voice)
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Sélectionner une voix" />
                          </SelectTrigger>
                          <SelectContent>
                            {frenchVoices.map((voice) => (
                              <SelectItem key={voice.name} value={voice.name}>
                                {voice.name} ({voice.lang})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={handleClearConversation}
              disabled={messages.length === 0}
              aria-label="Effacer la conversation"
            >
              <Trash2 className="w-5 h-5 text-slate-400" />
            </Button>
          </div>
        </div>
      </motion.header>

      {/* Main content */}
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Mode Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <ModeToggle mode={mode} onModeChange={setMode} />
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Robot Panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1"
          >
            <GlassCard variant="premium" className="w-full p-8">
              {/* Robot Avatar */}
              <div className="flex justify-center mb-6">
                <RobotAvatar state={currentVoiceState} size="lg" />
              </div>

              {/* Voice Orb with Waveform */}
              <div className="flex justify-center mb-6">
                <VoiceOrb
                  state={currentVoiceState}
                  size="xl"
                  showWaveform={mode !== "text"}
                  audioStream={audioStreamRef.current}
                />
              </div>

              {/* Voice Controls */}
              {mode !== "text" && speechSupported.recognition && (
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

                  {/* Live Transcript Preview */}
                  {(transcript || editableTranscript) && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="w-full space-y-2"
                    >
                      <Label className="text-xs text-slate-600">
                        Transcription (éditable) :
                      </Label>
                      <textarea
                        value={editableTranscript || transcript}
                        onChange={(e) => setEditableTranscript(e.target.value)}
                        className="w-full min-h-[60px] px-3 py-2 rounded-lg border border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 outline-none resize-none text-sm"
                        placeholder="Votre transcription apparaîtra ici..."
                      />
                      {editableTranscript && (
                        <Button
                          onClick={() => handleSend(editableTranscript)}
                          className="w-full"
                          size="sm"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          Envoyer
                        </Button>
                      )}
                    </motion.div>
                  )}
                </div>
              )}

              {/* Mode info */}
              <div className="mt-6 p-4 rounded-lg bg-blue-50/50 border border-blue-200/50">
                <p className="text-xs text-slate-600 text-center">
                  {mode === "text" && "Mode texte : Tapez votre message"}
                  {mode === "voice-text" && "Mode voix → texte : Parlez, répondez en texte"}
                  {mode === "voice-voice" && "Mode voix → voix : Parlez, répondez en voix"}
                </p>
              </div>
            </GlassCard>
          </motion.div>

          {/* Right: Chat */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2"
          >
            <GlassCard variant="premium" className="h-[calc(100vh-16rem)] flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <Sparkles className="w-16 h-16 text-blue-400 mb-4" />
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">
                      Comment puis-je vous aider ?
                    </h2>
                    <p className="text-slate-600 max-w-md mb-6">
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
                    {messages.length > 0 &&
                      messages.length < 4 &&
                      suggestions.length > 0 &&
                      !isLoading && (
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

              {/* Input (only for text mode) */}
              {mode === "text" && (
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
              )}
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

