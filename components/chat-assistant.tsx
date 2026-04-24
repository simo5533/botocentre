"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/context/AuthContext"

// Type local pour les messages dans le composant
type LocalMessage = {
  id: string
  sender: "user" | "assistant"
  text: string
}

export function ChatAssistant() {
  const { student } = useAuth()
  const [messages, setMessages] = useState<LocalMessage[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Load suggestions and history on mount
  useEffect(() => {
    const loadInitialData = async () => {
      // Load suggestions
      try {
        const suggestionsRes = await fetch("/api/chat/suggestions")
        if (suggestionsRes.ok) {
          const suggestionsData = (await suggestionsRes.json()) as { suggestions: string[] }
          setSuggestions(suggestionsData.suggestions)
        }
      } catch (err) {
        console.error("Erreur lors du chargement des suggestions:", err)
      }

      // Load history if student is logged in
      if (student && !historyLoaded) {
        try {
          const historyRes = await fetch(`/api/chat/history?studentId=${student.id}`)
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
              // Map history to LocalMessage format
              const historyMessages: LocalMessage[] = historyData.messages.map((msg) => ({
                id: `history-${msg.id}`,
                sender: msg.sender,
                text: msg.text,
              }))
              setMessages(historyMessages)
            } else {
              // No history, show welcome message
              const name = student.firstName || ""
              setMessages([
                {
                  id: "welcome",
                  sender: "assistant",
                  text: name
                    ? `Bonjour ${name} 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?`
                    : "Bonjour 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?",
                },
              ])
            }
          } else {
            // Error loading history, show welcome message
            const name = student.firstName || ""
            setMessages([
              {
                id: "welcome",
                sender: "assistant",
                text: name
                  ? `Bonjour ${name} 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?`
                  : "Bonjour 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?",
              },
            ])
          }
        } catch (err) {
          console.error("Erreur lors du chargement de l'historique:", err)
          // Show welcome message on error
          const name = student.firstName || ""
          setMessages([
            {
              id: "welcome",
              sender: "assistant",
              text: name
                ? `Bonjour ${name} 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?`
                : "Bonjour 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?",
            },
          ])
        }
        setHistoryLoaded(true)
      } else if (!student && messages.length === 0) {
        // No student, show generic welcome
        setMessages([
          {
            id: "welcome",
            sender: "assistant",
            text: "Bonjour 👋 Je suis votre Assistant Scolarité. Comment puis-je vous aider aujourd'hui ?",
          },
        ])
        setHistoryLoaded(true)
      }
    }

    loadInitialData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student])

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Handle sending a message (can be called from form or suggestion click)
  const handleSend = async (forcedQuestion?: string) => {
    const question = (forcedQuestion ?? input).trim()
    if (!question) return

    // Require user from AuthContext
    if (!student) {
      setError("Veuillez vous connecter pour utiliser l'assistant.")
      return
    }

    // Immediately append user message
    const userMsg: LocalMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: question,
    }

    setMessages((prev) => [...prev, userMsg])
    if (!forcedQuestion) setInput("")
    setIsLoading(true)
    setError(null)

    let data: { answer?: string; error?: string } | null = null

    try {
      console.log("CHAT: Sending request", { studentId: student.id, question })

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.id,
          question,
        }),
      })

      console.log("CHAT: Received response", { status: res.status, ok: res.ok })

      // Parse JSON once, with error handling
      try {
        data = await res.json()
        console.log("CHAT: Parsed JSON", { hasAnswer: !!data?.answer, hasError: !!data?.error })
      } catch (parseError) {
        console.error("CHAT FETCH ERROR: Failed to parse JSON response", parseError)
        data = null
      }

      if (!res.ok) {
        const message =
          data?.error ||
          "Une erreur est survenue côté serveur. Merci de réessayer plus tard."
        console.error("CHAT FETCH ERROR: Server returned error", res.status, message)
        setError(message)
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-error-${Date.now()}`,
            sender: "assistant",
            text:
              "Je rencontre un problème technique pour le moment. Merci de réessayer plus tard.",
          },
        ])
      } else {
        // Success path - ensure we always have an answer
        const answer =
          data?.answer?.trim() ||
          "Je suis l'assistant du service scolarité. Je n'ai pas de réponse précise, mais vous pouvez contacter le service scolarité pour plus de détails."

        console.log("CHAT: Adding assistant message", { answerLength: answer.length })

        const assistantMsg: LocalMessage = {
          id: `assistant-${Date.now()}`,
          sender: "assistant",
          text: answer,
        }
        setMessages((prev) => [...prev, assistantMsg])
      }
    } catch (err) {
      console.error("CHAT FETCH ERROR", err)
      setError(
        "Impossible de contacter le serveur. Vérifiez votre connexion internet."
      )
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-network-${Date.now()}`,
          sender: "assistant",
          text:
            "Je n'arrive pas à joindre le serveur pour le moment. Merci de réessayer un peu plus tard.",
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    await handleSend()
  }

  const handleSuggestionClick = (question: string) => {
    if (isLoading) return
    handleSend(question)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="rounded-3xl bg-white/5 backdrop-blur-xl border border-white/20 shadow-2xl flex flex-col h-[600px] md:h-[500px] overflow-hidden"
    >
      {/* Header */}
      <div className="border-b border-white/20 p-6 bg-gradient-to-r from-purple-600/30 via-pink-600/30 to-blue-600/30 backdrop-blur-md">
        <h3 className="text-xl font-bold text-white mb-1">Assistant Scolarité</h3>
        <p className="text-sm text-white/80">Posez vos questions administratives</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <AnimatePresence>
          {messages.map((msg, idx) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: idx * 0.05 }}
              className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl text-white ${
                  msg.sender === "user"
                    ? "bg-gradient-to-br from-purple-600 to-pink-600 rounded-br-none shadow-lg"
                    : "bg-purple-500/30 backdrop-blur-sm border border-purple-400/50 rounded-bl-none"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing Indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-2"
          >
            <div className="bg-purple-500/30 backdrop-blur-sm border border-purple-400/50 rounded-2xl px-4 py-3 rounded-bl-none">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Number.POSITIVE_INFINITY, duration: 0.6 }}
                    className="w-2 h-2 bg-purple-300 rounded-full"
                  />
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Number.POSITIVE_INFINITY, duration: 0.6, delay: 0.1 }}
                    className="w-2 h-2 bg-purple-300 rounded-full"
                  />
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Number.POSITIVE_INFINITY, duration: 0.6, delay: 0.2 }}
                    className="w-2 h-2 bg-purple-300 rounded-full"
                  />
                </div>
                <span className="text-xs text-white/80">L'assistant est en train de répondre...</span>
              </div>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Question Suggestions - Show when there are messages and not loading */}
      {suggestions.length > 0 && messages.length > 0 && !isLoading && (
        <div className="px-6 pb-3 border-t border-white/20 pt-3">
          <p className="text-xs text-white/80 mb-2 font-medium">Questions rapides :</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.slice(0, 4).map((suggestion, idx) => (
              <motion.button
                key={idx}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleSuggestionClick(suggestion)}
                disabled={isLoading}
                className="text-xs px-3 py-1.5 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-full text-white hover:from-purple-500/30 hover:to-pink-500/30 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {suggestion}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="px-6 pb-2">
          <p className="text-xs text-red-400">{error}</p>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSendMessage} className="border-t border-white/20 p-4 bg-white/5">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez votre question..."
            disabled={isLoading}
            className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 disabled:opacity-50"
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-6 py-2 bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 hover:shadow-lg hover:shadow-purple-500/50 text-white rounded-lg font-medium transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "..." : "Envoyer"}
          </motion.button>
        </div>
      </form>
    </motion.div>
  )
}
