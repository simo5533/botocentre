/**
 * Assistant Sidebar Component
 * 
 * Left sidebar with: user header, primary actions, topics, history, settings
 */

"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { useAuth } from "@/context/AuthContext"
import { 
  MessageSquare, 
  Mic, 
  History, 
  Settings, 
  User,
  ChevronRight
} from "lucide-react"
import { cn } from "@/lib/utils"

export function AssistantSidebar() {
  const { student } = useAuth()
  const [activeSection, setActiveSection] = useState<"chat" | "voice" | null>(null)

  const topics = [
    "Génération d'attestation",
    "Consultation de notes",
    "Inscription",
    "Contact scolarité",
  ]

  const recentConversations = [
    { id: 1, title: "Comment générer une attestation ?", time: "Il y a 2h" },
    { id: 2, title: "Consulter mes notes", time: "Hier" },
    { id: 3, title: "Réinscription rentrée", time: "Il y a 3 jours" },
  ]

  return (
    <div className="h-full flex flex-col gap-4">
      {/* User Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="assistant-glass p-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
            <User className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="assistant-text-primary font-semibold truncate">
              {student?.firstName} {student?.lastName}
            </p>
            <p className="assistant-text-muted text-sm truncate">
              {student?.filiere}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Primary Actions */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="assistant-glass p-4 space-y-3"
      >
        <h3 className="assistant-text-secondary text-xs font-semibold uppercase tracking-wider mb-3">
          Actions
        </h3>
        
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setActiveSection(activeSection === "chat" ? null : "chat")}
          className={cn(
            "w-full p-4 rounded-xl text-left transition-all",
            activeSection === "chat"
              ? "assistant-btn-primary"
              : "bg-white/5 hover:bg-white/10 border border-white/10"
          )}
        >
          <div className="flex items-center gap-3">
            <MessageSquare className={cn(
              "w-6 h-6",
              activeSection === "chat" ? "text-white" : "assistant-text-accent"
            )} />
            <div>
              <p className={cn(
                "font-semibold",
                activeSection === "chat" ? "text-white" : "assistant-text-primary"
              )}>
                Chat
              </p>
              <p className={cn(
                "text-xs",
                activeSection === "chat" ? "text-white/80" : "assistant-text-muted"
              )}>
                Conversation textuelle
              </p>
            </div>
          </div>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setActiveSection(activeSection === "voice" ? null : "voice")}
          className={cn(
            "w-full p-4 rounded-xl text-left transition-all",
            activeSection === "voice"
              ? "assistant-btn-primary"
              : "bg-white/5 hover:bg-white/10 border border-white/10"
          )}
        >
          <div className="flex items-center gap-3">
            <Mic className={cn(
              "w-6 h-6",
              activeSection === "voice" ? "text-white" : "assistant-text-accent"
            )} />
            <div>
              <p className={cn(
                "font-semibold",
                activeSection === "voice" ? "text-white" : "assistant-text-primary"
              )}>
                Voix
              </p>
              <p className={cn(
                "text-xs",
                activeSection === "voice" ? "text-white/80" : "assistant-text-muted"
              )}>
                Assistant vocal
              </p>
            </div>
          </div>
        </motion.button>
      </motion.div>

      {/* Topics */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="assistant-glass p-4 flex-1 min-h-0 flex flex-col"
      >
        <h3 className="assistant-text-secondary text-xs font-semibold uppercase tracking-wider mb-3">
          Sujets Rapides
        </h3>
        <div className="flex-1 overflow-y-auto space-y-2">
          {topics.map((topic, idx) => (
            <motion.button
              key={idx}
              whileHover={{ x: 4 }}
              className="w-full p-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="assistant-text-secondary text-sm">{topic}</span>
                <ChevronRight className="w-4 h-4 assistant-text-muted" />
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* History */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="assistant-glass p-4"
      >
        <div className="flex items-center gap-2 mb-3">
          <History className="w-4 h-4 assistant-text-accent" />
          <h3 className="assistant-text-secondary text-xs font-semibold uppercase tracking-wider">
            Historique
          </h3>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {recentConversations.map((conv) => (
            <motion.button
              key={conv.id}
              whileHover={{ x: 4 }}
              className="w-full p-2 rounded-lg bg-white/5 hover:bg-white/10 text-left transition-all"
            >
              <p className="assistant-text-primary text-sm truncate">{conv.title}</p>
              <p className="assistant-text-muted text-xs">{conv.time}</p>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Settings */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="assistant-glass p-4"
      >
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full p-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center gap-3 transition-all"
        >
          <Settings className="w-5 h-5 assistant-text-accent" />
          <span className="assistant-text-primary text-sm font-medium">Paramètres</span>
        </motion.button>
      </motion.div>
    </div>
  )
}

