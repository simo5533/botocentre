/**
 * Speech-to-Text Utilities
 * 
 * Web Speech API with one-shot listening and silence detection
 */

export interface STTOptions {
  lang?: string
  continuous?: boolean
  interimResults?: boolean
  onInterimResult?: (text: string) => void
  onFinalResult?: (text: string) => void
  onError?: (error: Error) => void
  timeout?: number
}

export interface STTController {
  start: () => Promise<void>
  stop: () => void
  isSupported: () => boolean
  isListening: () => boolean
}

/**
 * Listen once and return final transcript
 * Auto-stops on silence (1200ms) or max duration (12s)
 */
export function listenOnce(
  lang: string = "fr-FR",
  onInterim?: (text: string) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Reconnaissance vocale non disponible"))
      return
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) {
      reject(new Error("Reconnaissance vocale non supportée par votre navigateur"))
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = lang
    recognition.continuous = true // So we can detect silence
    recognition.interimResults = true

    let finalText = ""
    let interimText = ""
    let silenceTimer: NodeJS.Timeout | null = null
    let maxDurationTimer: NodeJS.Timeout | null = null
    let hasResolved = false

    const SILENCE_TIMEOUT = 1200 // 1.2s silence = stop
    const MAX_DURATION = 12000 // 12s max

    const cleanup = () => {
      if (silenceTimer) {
        clearTimeout(silenceTimer)
        silenceTimer = null
      }
      if (maxDurationTimer) {
        clearTimeout(maxDurationTimer)
        maxDurationTimer = null
      }
      try {
        recognition.stop()
      } catch (e) {
        // Already stopped
      }
    }

    const finalize = () => {
      if (hasResolved) return
      hasResolved = true
      cleanup()

      const transcript = (finalText.trim() || interimText.trim()).trim()

      if (transcript.length >= 2) {
        resolve(transcript)
      } else {
        // "no-speech" is a normal case (user didn't speak), not an error
        // Use a special error that can be handled silently by the caller
        const noSpeechError = new Error("no-speech")
        // Mark it as non-critical so it doesn't show in console
        ;(noSpeechError as any).isNoSpeech = true
        reject(noSpeechError)
      }
    }

    // Max duration timer
    maxDurationTimer = setTimeout(() => {
      if (!hasResolved) {
        finalize()
      }
    }, MAX_DURATION)

    // Reset silence timer
    const resetSilenceTimer = () => {
      if (silenceTimer) {
        clearTimeout(silenceTimer)
      }
      silenceTimer = setTimeout(() => {
        if (!hasResolved && (finalText || interimText)) {
          // We have some text and silence detected - finalize
          finalize()
        }
      }, SILENCE_TIMEOUT)
    }

    recognition.onstart = () => {
      // Start silence detection
      resetSilenceTimer()
    }

    recognition.onresult = (event: any) => {
      // Reset silence timer on any result
      resetSilenceTimer()

      let newFinalText = ""
      let newInterimText = ""

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          newFinalText += transcript + " "
        } else {
          newInterimText += transcript
        }
      }

      if (newFinalText) {
        finalText += newFinalText
      }

      if (newInterimText) {
        interimText = newInterimText
      } else if (newFinalText) {
        // Clear interim when we get final
        interimText = ""
      }

      // Update interim callback
      if (onInterim && (newInterimText || newFinalText)) {
        onInterim(finalText + interimText)
      }
    }

    recognition.onerror = (event: any) => {
      cleanup()

      if (hasResolved) return

      let errorMessage = "Erreur lors de la reconnaissance vocale"

      switch (event.error) {
        case "no-speech":
          errorMessage = "Aucune parole détectée"
          break
        case "audio-capture":
          errorMessage = "Impossible d'accéder au microphone"
          break
        case "not-allowed":
          errorMessage = "Accès au microphone refusé"
          break
        case "network":
          errorMessage = "Erreur réseau"
          break
        case "aborted":
          // User stopped - not an error
          if (finalText || interimText) {
            finalize()
            return
          }
          errorMessage = "Reconnaissance interrompue"
          break
        default:
          errorMessage = `Erreur: ${event.error || "unknown"}`
      }

      // Ensure errorMessage is never empty
      if (!errorMessage || errorMessage.trim() === "") {
        errorMessage = "Erreur réseau inconnue"
      }

      hasResolved = true
      reject(new Error(errorMessage))
    }

    recognition.onend = () => {
      cleanup()

      if (!hasResolved) {
        // Recognition ended naturally
        finalize()
      }
    }

    try {
      recognition.start()
    } catch (error) {
      cleanup()
      hasResolved = true
      reject(
        error instanceof Error
          ? error
          : new Error("Impossible de démarrer la reconnaissance vocale")
      )
    }
  })
}

class WebSpeechSTT implements STTController {
  private recognition: any = null
  private isActive = false
  private timeoutId: NodeJS.Timeout | null = null
  private options: Required<Omit<STTOptions, "onInterimResult" | "onFinalResult" | "onError">> & {
    onInterimResult?: (text: string) => void
    onFinalResult?: (text: string) => void
    onError?: (error: Error) => void
  }

  constructor(options: STTOptions = {}) {
    this.options = {
      lang: options.lang || "fr-FR",
      continuous: options.continuous ?? true,
      interimResults: options.interimResults ?? true,
      timeout: options.timeout || 30000, // 30s default
      onInterimResult: options.onInterimResult,
      onFinalResult: options.onFinalResult,
      onError: options.onError,
    }
  }

  isSupported(): boolean {
    if (typeof window === "undefined") return false
    return (
      "SpeechRecognition" in window || "webkitSpeechRecognition" in window
    )
  }

  isListening(): boolean {
    return this.isActive
  }

  async start(): Promise<void> {
    if (!this.isSupported()) {
      throw new Error("Reconnaissance vocale non supportée par votre navigateur")
    }

    if (this.isActive) {
      return
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition

    this.recognition = new SpeechRecognition()
    this.recognition.lang = this.options.lang
    this.recognition.continuous = this.options.continuous
    this.recognition.interimResults = this.options.interimResults

    return new Promise((resolve, reject) => {
      this.recognition.onstart = () => {
        this.isActive = true
        resolve()

        // Timeout for silence
        if (this.options.timeout > 0) {
          this.timeoutId = setTimeout(() => {
            if (this.isActive) {
              this.stop()
              this.options.onError?.(
                new Error("Aucune parole détectée. Veuillez réessayer.")
              )
            }
          }, this.options.timeout)
        }
      }

      this.recognition.onresult = (event: any) => {
        let interimText = ""
        let finalText = ""

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalText += transcript + " "
          } else {
            interimText += transcript
          }
        }

        if (interimText && this.options.onInterimResult) {
          this.options.onInterimResult(interimText)
        }

        if (finalText && this.options.onFinalResult) {
          this.options.onFinalResult(finalText.trim())
        }
      }

      this.recognition.onerror = (event: any) => {
        let errorMessage = "Erreur lors de la reconnaissance vocale"

        switch (event.error) {
          case "not-allowed":
            errorMessage =
              "Accès au microphone refusé. Veuillez autoriser l'accès dans les paramètres du navigateur."
            break
          case "no-speech":
            // This is handled by timeout
            return
          case "audio-capture":
            errorMessage =
              "Impossible d'accéder au microphone. Vérifiez les permissions."
            break
          case "network":
            errorMessage = "Erreur réseau. Vérifiez votre connexion internet."
            break
          case "aborted":
            // User stopped, not an error
            return
          default:
            errorMessage = `Erreur: ${event.error}`
        }

        this.isActive = false
        this.options.onError?.(new Error(errorMessage))
        reject(new Error(errorMessage))
      }

      this.recognition.onend = () => {
        this.isActive = false
        if (this.timeoutId) {
          clearTimeout(this.timeoutId)
          this.timeoutId = null
        }
        // Don't auto-restart, let user control via click-to-talk
      }

      try {
        this.recognition.start()
      } catch (error) {
        this.isActive = false
        reject(
          error instanceof Error
            ? error
            : new Error("Impossible de démarrer la reconnaissance vocale")
        )
      }
    })
  }

  stop(): void {
    if (!this.isActive || !this.recognition) return

    try {
      this.recognition.stop()
    } catch (error) {
      console.error("Error stopping recognition:", error)
    }

    this.isActive = false

    if (this.timeoutId) {
      clearTimeout(this.timeoutId)
      this.timeoutId = null
    }
  }
}

export function createSTTController(options: STTOptions = {}): STTController {
  return new WebSpeechSTT(options)
}

export function isSTTSupported(): boolean {
  if (typeof window === "undefined") return false
  return (
    "SpeechRecognition" in window || "webkitSpeechRecognition" in window
  )
}
