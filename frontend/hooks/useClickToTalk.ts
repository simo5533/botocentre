/**
 * Click-to-Talk Hook
 * 
 * Manages voice recording with toggle behavior (click to start, click to stop)
 */

"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { AudioRecorder } from "@/lib/voice/audio-recorder"
import {
  stopSpeechRecognition,
  isSpeechRecognitionSupported,
} from "@/lib/voice-utils"
import { getTTSControls } from "@/lib/voice/tts-controls"

export type VoiceControllerState =
  | "idle"
  | "recording"
  | "processing"
  | "thinking"
  | "speaking"
  | "error"
  | "offline"

export interface UseClickToTalkOptions {
  autoSend?: boolean
  voiceReplyEnabled?: boolean
  onTranscript?: (transcript: string) => void
  onError?: (error: Error) => void
}

export interface UseClickToTalkReturn {
  state: VoiceControllerState
  transcript: string
  editableTranscript: string
  isRecording: boolean
  audioStream: MediaStream | null
  toggleRecording: () => Promise<void>
  stopRecording: () => Promise<void>
  stopSpeaking: () => void
  setEditableTranscript: (text: string) => void
  sendTranscript: () => void
}

// Mutex to prevent race conditions
let isProcessing = false

export function useClickToTalk(
  options: UseClickToTalkOptions = {}
): UseClickToTalkReturn {
  const {
    autoSend = false,
    onTranscript,
    onError,
  } = options

  const [state, setState] = useState<VoiceControllerState>("idle")
  const [transcript, setTranscript] = useState("")
  const [editableTranscript, setEditableTranscript] = useState("")
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null)

  const audioRecorderRef = useRef<AudioRecorder | null>(null)
  const recognitionRef = useRef<any>(null)
  const ttsControls = getTTSControls()

  // Cleanup function
  const cleanup = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (e) {
        // Already stopped
      }
      recognitionRef.current = null
    }
    if (audioRecorderRef.current) {
      audioRecorderRef.current.stop().catch(console.error)
      audioRecorderRef.current = null
    }
    setAudioStream((currentStream) => {
      if (currentStream) {
        currentStream.getTracks().forEach((track) => track.stop())
      }
      return null
    })
    stopSpeechRecognition()
    ttsControls.stop()
    isProcessing = false
  }, [ttsControls])

  // Stop speaking
  const stopSpeaking = useCallback(() => {
    ttsControls.stop()
    setState((currentState) => {
      if (currentState === "speaking") {
        return "idle"
      }
      return currentState
    })
  }, [ttsControls])

  // Stop recording
  const stopRecording = useCallback(async () => {
    if (isProcessing) return
    
    setState((currentState) => {
      if (currentState !== "recording") return currentState
      
      isProcessing = true
      setState("processing")

      // Stop Web Speech Recognition
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (e) {
          // Already stopped
        }
        recognitionRef.current = null
      }
      stopSpeechRecognition()

      // Stop MediaRecorder
      if (audioRecorderRef.current) {
        audioRecorderRef.current.stop().catch(console.error)
        audioRecorderRef.current = null
      }

      // Stop audio stream
      setAudioStream((currentStream) => {
        if (currentStream) {
          currentStream.getTracks().forEach((track) => track.stop())
        }
        return null
      })

      // Get final transcript
      setTranscript((currentTranscript) => {
        setEditableTranscript((currentEditable) => {
          const finalTranscript = currentEditable || currentTranscript

          if (finalTranscript.trim().length > 0) {
            // Auto-send if enabled
            if (autoSend) {
              setTimeout(() => {
                setState("thinking")
                onTranscript?.(finalTranscript)
                isProcessing = false
              }, 100)
            } else {
              setTimeout(() => {
                setState("idle")
                isProcessing = false
              }, 100)
            }
          } else {
            setTimeout(() => {
              setState("idle")
              isProcessing = false
            }, 100)
          }
          
          return finalTranscript
        })
        return currentTranscript
      })

      return "processing"
    })
  }, [autoSend, onTranscript])

  // Toggle recording
  const toggleRecording = useCallback(async () => {
    // Prevent double clicks
    if (isProcessing) return

    if (state === "recording") {
      await stopRecording()
      return
    }

    if (state !== "idle") {
      // If speaking, stop it
      if (state === "speaking") {
        stopSpeaking()
      }
      return
    }

    // Check if online
    if (!navigator.onLine) {
      setState("offline")
      onError?.(new Error("Pas de connexion internet"))
      setTimeout(() => setState("idle"), 2000)
      return
    }

    // Check if STT is supported
    if (!isSpeechRecognitionSupported()) {
      setState("error")
      onError?.(new Error("Reconnaissance vocale non supportée par votre navigateur"))
      setTimeout(() => setState("idle"), 2000)
      return
    }

    isProcessing = true
    setState("recording")
    setTranscript("")
    setEditableTranscript("")

    try {
      // Start MediaRecorder for waveform visualization
      const recorder = new AudioRecorder()
      audioRecorderRef.current = recorder
      const stream = await recorder.start()
      setAudioStream(stream)

      // Start Web Speech API for STT with continuous mode
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      const recognition = new SpeechRecognition()
      recognition.lang = "fr-FR"
      recognition.continuous = true
      recognition.interimResults = true

      recognition.onresult = (event: any) => {
        let interimTranscript = ""
        let finalTranscript = ""

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript + " "
          } else {
            interimTranscript += transcript
          }
        }

        if (interimTranscript) {
          setTranscript((prev) => prev + interimTranscript)
          setEditableTranscript((prev) => {
            const newText = prev + interimTranscript
            return newText
          })
        }
        if (finalTranscript) {
          setTranscript((prev) => prev + finalTranscript)
          setEditableTranscript((prev) => prev + finalTranscript)
        }
      }

      recognition.onerror = (event: any) => {
        console.error("Recognition error:", event.error)
        if (event.error === "no-speech") {
          // This is normal, just continue
          return
        }
        
        let errorMessage = "Erreur lors de la reconnaissance vocale"
        if (event.error === "not-allowed") {
          errorMessage = "Accès au microphone refusé. Veuillez autoriser l'accès dans les paramètres du navigateur."
        } else if (event.error === "network") {
          errorMessage = "Erreur réseau. Vérifiez votre connexion internet."
        }
        
        setState("error")
        onError?.(new Error(errorMessage))
        cleanup()
        setTimeout(() => setState("idle"), 3000)
        isProcessing = false
      }

      recognition.onend = () => {
        // Only restart if we're still in recording state (user didn't manually stop)
        setState((currentState) => {
          if (currentState === "recording") {
            // Recognition ended naturally, but user should click to stop
            // So we restart it
            try {
              recognition.start()
            } catch (e) {
              // Already started or error
            }
          }
          return currentState
        })
      }

      recognitionRef.current = recognition
      recognition.start()
      isProcessing = false // Allow stop now
    } catch (error) {
      console.error("Voice recognition error:", error)
      
      let errorMessage = "Erreur lors de la reconnaissance vocale"
      if (error instanceof Error) {
        if (error.message.includes("not-allowed") || error.message.includes("refusé")) {
          errorMessage = "Accès au microphone refusé. Veuillez autoriser l'accès dans les paramètres du navigateur."
        } else if (error.message.includes("no device") || error.message.includes("device")) {
          errorMessage = "Aucun microphone détecté. Veuillez connecter un microphone."
        } else if (error.message.includes("network")) {
          errorMessage = "Erreur réseau. Vérifiez votre connexion internet."
        } else {
          errorMessage = error.message
        }
      }

      setState("error")
      onError?.(new Error(errorMessage))
      
      // Cleanup
      cleanup()
      
      setTimeout(() => setState("idle"), 3000)
      isProcessing = false
    }
  }, [state, onError, cleanup, stopRecording, stopSpeaking])

  // Send transcript
  const sendTranscript = useCallback(() => {
    const text = editableTranscript || transcript
    if (text.trim().length > 0) {
      setState("thinking")
      onTranscript?.(text)
      setTranscript("")
      setEditableTranscript("")
    }
  }, [editableTranscript, transcript, onTranscript])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup()
    }
  }, [cleanup])

  // Keyboard: ESC to stop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (state === "recording") {
          stopRecording()
        } else if (state === "speaking") {
          stopSpeaking()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [state, stopRecording, stopSpeaking])

  return {
    state,
    transcript,
    editableTranscript,
    isRecording: state === "recording",
    audioStream,
    toggleRecording,
    stopRecording,
    stopSpeaking,
    setEditableTranscript,
    sendTranscript,
  }
}
