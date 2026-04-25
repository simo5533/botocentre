/**
 * TTS Controls Utilities
 * 
 * Advanced Text-to-Speech with controls (speed, voice, pause/resume/stop)
 */

export interface TTSOptions {
  lang?: string
  pitch?: number
  rate?: number
  volume?: number
  voice?: SpeechSynthesisVoice
}

export interface TTSControls {
  speak: (text: string, options?: TTSOptions) => Promise<void>
  pause: () => void
  resume: () => void
  stop: () => void
  setRate: (rate: number) => void
  setPitch: (pitch: number) => void
  setVolume: (volume: number) => void
  setVoice: (voice: SpeechSynthesisVoice) => void
  getVoices: () => SpeechSynthesisVoice[]
  getFrenchVoices: () => SpeechSynthesisVoice[]
  isSupported: () => boolean
  isSpeaking: () => boolean
  isPaused: () => boolean
}

class TTSController implements TTSControls {
  private utterance: SpeechSynthesisUtterance | null = null
  private currentOptions: TTSOptions = {
    lang: "fr-FR",
    pitch: 1,
    rate: 1,
    volume: 1,
  }

  isSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window
  }

  getVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return []
    return speechSynthesis.getVoices()
  }

  getFrenchVoices(): SpeechSynthesisVoice[] {
    return this.getVoices().filter(
      (voice) => voice.lang.startsWith("fr") || voice.lang.includes("French")
    )
  }

  async speak(text: string, options?: TTSOptions): Promise<void> {
    if (!this.isSupported()) {
      throw new Error("Synthèse vocale non supportée")
    }

    // Stop any current speech
    this.stop()

    const opts = { ...this.currentOptions, ...options }
    this.currentOptions = opts

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = opts.lang || "fr-FR"
      utterance.pitch = opts.pitch || 1
      utterance.rate = opts.rate || 1
      utterance.volume = opts.volume || 1

      if (opts.voice) {
        utterance.voice = opts.voice
      } else {
        // Auto-select best French voice
        const frenchVoices = this.getFrenchVoices()
        if (frenchVoices.length > 0) {
          // Prefer native voices
          const native = frenchVoices.find((v) => v.localService)
          utterance.voice = native || frenchVoices[0]
        }
      }

      utterance.onend = () => {
        this.utterance = null
        resolve()
      }

      utterance.onerror = (error) => {
        this.utterance = null
        reject(error)
      }

      this.utterance = utterance
      speechSynthesis.speak(utterance)
    })
  }

  pause(): void {
    if (this.isSupported() && speechSynthesis.speaking) {
      speechSynthesis.pause()
    }
  }

  resume(): void {
    if (this.isSupported() && speechSynthesis.paused) {
      speechSynthesis.resume()
    }
  }

  stop(): void {
    if (this.isSupported()) {
      speechSynthesis.cancel()
      this.utterance = null
    }
  }

  setRate(rate: number): void {
    this.currentOptions.rate = Math.max(0.1, Math.min(2, rate))
    if (this.utterance) {
      this.utterance.rate = this.currentOptions.rate
    }
  }

  setPitch(pitch: number): void {
    this.currentOptions.pitch = Math.max(0, Math.min(2, pitch))
    if (this.utterance) {
      this.utterance.pitch = this.currentOptions.pitch
    }
  }

  setVolume(volume: number): void {
    this.currentOptions.volume = Math.max(0, Math.min(1, volume))
    if (this.utterance) {
      this.utterance.volume = this.currentOptions.volume
    }
  }

  setVoice(voice: SpeechSynthesisVoice): void {
    this.currentOptions.voice = voice
    if (this.utterance) {
      this.utterance.voice = voice
    }
  }

  isSpeaking(): boolean {
    return this.isSupported() && speechSynthesis.speaking
  }

  isPaused(): boolean {
    return this.isSupported() && speechSynthesis.paused
  }
}

// Singleton instance
let ttsInstance: TTSController | null = null

export function getTTSControls(): TTSControls {
  if (!ttsInstance) {
    ttsInstance = new TTSController()
  }
  return ttsInstance
}

