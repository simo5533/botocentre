/**
 * Assistant Right Panel Component
 * 
 * Right panel for voice/orb focus: robot hero, mic button, transcript, TTS controls
 */

"use client"

import { motion } from "framer-motion"
import { RobotAvatar } from "../RobotAvatar"
import { VoiceOrb, type VoiceState } from "../VoiceOrb"
import { Mic, Volume2, VolumeX, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export interface AssistantRightPanelProps {
  voiceState?: VoiceState
  isListening?: boolean
  transcript?: string
  editableTranscript?: string
  onToggleRecording?: () => void
  onStopRecording?: () => void
  onStopSpeaking?: () => void
  onSendTranscript?: () => void
  setEditableTranscript?: (text: string) => void
  autoSpeak?: boolean
  onAutoSpeakToggle?: (enabled: boolean) => void
  autoSend?: boolean
  onAutoSendToggle?: (enabled: boolean) => void
  voiceControllerState?: "idle" | "recording" | "processing" | "thinking" | "speaking" | "error" | "offline"
  audioStream?: MediaStream | null
}

export function AssistantRightPanel({
  voiceState = "idle",
  transcript = "",
  editableTranscript = "",
  onToggleRecording,
  onStopRecording,
  onStopSpeaking,
  onSendTranscript,
  setEditableTranscript,
  autoSpeak = false,
  onAutoSpeakToggle,
  autoSend = false,
  onAutoSendToggle,
  voiceControllerState = "idle",
  audioStream,
}: AssistantRightPanelProps) {
  // Update state text based on voice controller state
  const getStateText = (state: typeof voiceControllerState): string => {
    switch (state) {
      case "idle":
        return "Prêt à vous aider"
      case "recording":
        return "J'écoute..."
      case "processing":
        return "Traitement..."
      case "thinking":
        return "Je réfléchis..."
      case "speaking":
        return "Je parle..."
      case "error":
        return "Erreur"
      case "offline":
        return "Hors ligne"
      default:
        return "Prêt à vous aider"
    }
  }

  const getButtonLabel = (): string => {
    switch (voiceControllerState) {
      case "recording":
        return "Arrêter"
      case "processing":
        return "Traitement..."
      case "thinking":
      case "speaking":
        return "En cours..."
      default:
        return "Parler"
    }
  }

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Robot Hero */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="assistant-glass-elevated p-8 flex flex-col items-center"
      >
        {/* Robot Avatar */}
        <div className="mb-6">
          <RobotAvatar state={voiceState} size="lg" />
        </div>

        {/* Voice Orb */}
        <div className="mb-6 relative">
          <VoiceOrb
            state={voiceState}
            size="xl"
            showWaveform={voiceControllerState === "recording"}
            audioStream={audioStream}
          />
        </div>

        {/* State Text */}
        <motion.p
          key={voiceControllerState}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="assistant-text-accent text-lg font-semibold text-center"
        >
          {getStateText(voiceControllerState)}
        </motion.p>
      </motion.div>

      {/* Mic Button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="assistant-glass p-6 space-y-3"
      >
        <Button
          onClick={voiceControllerState === "recording" ? onStopRecording : onToggleRecording}
          disabled={!onToggleRecording || voiceControllerState === "processing" || voiceControllerState === "thinking"}
          className={cn(
            "w-full h-20 rounded-xl text-lg font-semibold",
            voiceControllerState === "recording"
              ? "bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 assistant-text-primary"
              : "assistant-btn-primary",
            (voiceControllerState === "processing" || voiceControllerState === "thinking") && "opacity-50 cursor-not-allowed"
          )}
        >
          {voiceControllerState === "processing" ? (
            <Loader2 className="w-6 h-6 mr-2 animate-spin" />
          ) : (
            <Mic className="w-6 h-6 mr-2" />
          )}
          {getButtonLabel()}
        </Button>
        
        {/* Helper text */}
        {voiceControllerState === "idle" && (
          <p className="assistant-text-muted text-xs text-center">
            Cliquez pour parler, cliquez encore pour arrêter
          </p>
        )}
        
        {/* ESC hint */}
        {(voiceControllerState === "recording" || voiceControllerState === "speaking") && (
          <p className="assistant-text-muted text-xs text-center">
            Appuyez sur ESC pour arrêter
          </p>
        )}
        
        {/* Stop speaking button when speaking */}
        {voiceControllerState === "speaking" && onStopSpeaking && (
          <Button
            onClick={onStopSpeaking}
            variant="outline"
            size="sm"
            className="w-full border-orange-500/50 text-orange-400 hover:bg-orange-500/20"
          >
            Arrêter la lecture
          </Button>
        )}
      </motion.div>

      {/* Live Transcript */}
      {(transcript || editableTranscript) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="assistant-glass p-4 space-y-3"
        >
          <h3 className="assistant-text-secondary text-xs font-semibold uppercase tracking-wider">
            Transcription {!autoSend && "(éditable)"}
          </h3>
          {autoSend ? (
            <p className="assistant-text-primary text-sm">{transcript || editableTranscript}</p>
          ) : (
            <>
              <textarea
                value={editableTranscript || transcript}
                onChange={(e) => setEditableTranscript?.(e.target.value)}
                className="w-full min-h-[80px] px-3 py-2 rounded-lg bg-white/5 border border-white/10 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/20 outline-none resize-none text-sm assistant-text-primary placeholder:assistant-text-muted"
                placeholder="Votre transcription apparaîtra ici..."
              />
              {(editableTranscript || transcript) && onSendTranscript && (
                <Button
                  onClick={onSendTranscript}
                  className="w-full assistant-btn-primary"
                  size="sm"
                >
                  Envoyer
                </Button>
              )}
            </>
          )}
        </motion.div>
      )}

      {/* TTS Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="assistant-glass p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="assistant-text-primary text-sm font-medium">Lecture vocale</p>
            <p className="assistant-text-muted text-xs">Réponses automatiques</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onAutoSpeakToggle?.(!autoSpeak)}
            className={cn(
              "rounded-full",
              autoSpeak
                ? "bg-blue-500/20 text-blue-400"
                : "bg-white/5 text-white/50"
            )}
          >
            {autoSpeak ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </Button>
        </div>
        
        {/* Auto-send toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <div>
            <p className="assistant-text-primary text-sm font-medium">Envoi automatique</p>
            <p className="assistant-text-muted text-xs">Envoyer après transcription</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onAutoSendToggle?.(!autoSend)}
            className={cn(
              "rounded-full",
              autoSend
                ? "bg-blue-500/20 text-blue-400"
                : "bg-white/5 text-white/50"
            )}
          >
            {autoSend ? (
              <span className="text-xs">✓</span>
            ) : (
              <span className="text-xs">○</span>
            )}
          </Button>
        </div>
      </motion.div>
    </div>
  )
}

