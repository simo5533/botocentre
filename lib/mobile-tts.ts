/**
 * TTS mobile — iOS/Android bloquent souvent speechSynthesis.
 * Utilise l'API serveur + élément <audio playsinline>.
 */

"use client"

import { unlockAudio } from "@/ai/voice/tts"
import {
  cleanTextForSpeech,
  registerExtraSpeechStopHandler,
  speakText,
  stopSpeechSynthesis,
} from "@/lib/voice-utils"

export function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false
  const ua = navigator.userAgent
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (navigator.maxTouchPoints > 1 && window.innerWidth < 1024)
  )
}

let audioUnlockVerified = false
let sharedAudio: HTMLAudioElement | null = null
let externalAudioRef: HTMLAudioElement | null = null
let playbackGeneration = 0
let ttsAbort: AbortController | null = null

function haltHtmlAudio(audio: HTMLAudioElement | null): void {
  if (!audio) return
  try {
    audio.pause()
    audio.removeAttribute("src")
    audio.load()
  } catch {
    // ignore
  }
}

function interruptAssistantPlayback(): void {
  playbackGeneration += 1
  ttsAbort?.abort()
  ttsAbort = null
  haltHtmlAudio(sharedAudio)
  haltHtmlAudio(externalAudioRef)
}

if (typeof window !== "undefined") {
  registerExtraSpeechStopHandler(interruptAssistantPlayback)
}

/** Coupe immédiatement la voix (speechSynthesis + <audio> serveur). */
export function stopAssistantAudio(): void {
  stopSpeechSynthesis()
}

export function registerMobileAudioElement(el: HTMLAudioElement | null): void {
  externalAudioRef = el
}

function configureInlinePlayback(audio: HTMLAudioElement): void {
  audio.setAttribute("playsinline", "true")
  audio.setAttribute("webkit-playsinline", "true")
  ;(audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true
}

function getSharedAudioElement(): HTMLAudioElement {
  if (externalAudioRef) {
    configureInlinePlayback(externalAudioRef)
    return externalAudioRef
  }

  if (!sharedAudio && typeof document !== "undefined") {
    sharedAudio = document.createElement("audio")
    configureInlinePlayback(sharedAudio)
    sharedAudio.preload = "auto"
    sharedAudio.volume = 1
    sharedAudio.style.cssText =
      "position:fixed;width:0;height:0;opacity:0;pointer-events:none;z-index:-1"
    document.body.appendChild(sharedAudio)
  }
  return sharedAudio!
}

/** À appeler pendant un geste utilisateur (tap, envoi, micro). Retourne true si débloqué. */
export async function unlockMobileAudio(): Promise<boolean> {
  if (typeof window === "undefined") return false

  await unlockAudio()

  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (Ctx) {
      const ctx = new Ctx()
      if (ctx.state === "suspended") await ctx.resume()
    }
  } catch {
    // ignore
  }

  try {
    const audio = getSharedAudioElement()
    audio.src =
      "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="
    audio.volume = 0.01
    await audio.play()
    audio.pause()
    audio.currentTime = 0
    audio.volume = 1
    audioUnlockVerified = true
    return true
  } catch {
    audioUnlockVerified = false
    return false
  }
}

function truncateForTTS(text: string, max = 800): string {
  const trimmed = text.trim()
  if (trimmed.length <= max) return trimmed
  const cut = trimmed.substring(0, max)
  const lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"))
  return lastStop > 200 ? cut.substring(0, lastStop + 1) : cut
}

function waitForAudioReady(audio: HTMLAudioElement, timeoutMs = 8000): Promise<void> {
  if (audio.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    const onReady = () => {
      cleanup()
      resolve()
    }
    const onError = () => {
      cleanup()
      reject(new Error("AUDIO_LOAD_ERROR"))
    }
    const timer = setTimeout(() => {
      cleanup()
      reject(new Error("AUDIO_LOAD_TIMEOUT"))
    }, timeoutMs)

    const cleanup = () => {
      clearTimeout(timer)
      audio.removeEventListener("canplaythrough", onReady)
      audio.removeEventListener("loadeddata", onReady)
      audio.removeEventListener("error", onError)
    }

    audio.addEventListener("canplaythrough", onReady, { once: true })
    audio.addEventListener("loadeddata", onReady, { once: true })
    audio.addEventListener("error", onError, { once: true })
  })
}

export async function speakViaServerTTS(text: string): Promise<void> {
  const cleaned = truncateForTTS(cleanTextForSpeech(text))
  if (!cleaned) return

  interruptAssistantPlayback()
  const myGen = playbackGeneration
  ttsAbort = new AbortController()
  const { signal } = ttsAbort

  if (isMobileDevice()) {
    await unlockMobileAudio()
  }

  if (myGen !== playbackGeneration || signal.aborted) return

  let response: Response
  try {
    response = await fetch("/api/tts", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleaned, voice: "shimmer", speed: 0.9 }),
      signal,
    })
  } catch {
    if (myGen !== playbackGeneration || signal.aborted) return
    throw new Error("TTS_NETWORK_ERROR")
  }

  if (myGen !== playbackGeneration || signal.aborted) return

  if (!response.ok) {
    let detail = ""
    try {
      const err = (await response.json()) as { error?: string; code?: string }
      detail = err.error || err.code || ""
    } catch {
      // ignore
    }
    throw new Error(`TTS_API_${response.status}${detail ? `: ${detail}` : ""}`)
  }

  const blob = await response.blob()
  if (!blob.size) {
    throw new Error("TTS_EMPTY_AUDIO")
  }

  if (myGen !== playbackGeneration || signal.aborted) return

  const url = URL.createObjectURL(blob)
  const audio = getSharedAudioElement()

  try {
    audio.src = url
    audio.load()
    try {
      await waitForAudioReady(audio)
    } catch {
      if (myGen !== playbackGeneration || signal.aborted) return
      throw new Error("AUDIO_LOAD_ERROR")
    }
    if (myGen !== playbackGeneration || signal.aborted) return
    await audio.play()

    await new Promise<void>((resolve, reject) => {
      const onEnded = () => {
        cleanup()
        resolve()
      }
      const onError = () => {
        cleanup()
        reject(new Error("AUDIO_PLAYBACK_ERROR"))
      }
      const onAbort = () => {
        cleanup()
        resolve()
      }
      const cleanup = () => {
        audio.removeEventListener("ended", onEnded)
        audio.removeEventListener("error", onError)
        signal.removeEventListener("abort", onAbort)
      }
      audio.addEventListener("ended", onEnded, { once: true })
      audio.addEventListener("error", onError, { once: true })
      signal.addEventListener("abort", onAbort, { once: true })
      if (signal.aborted) {
        cleanup()
        resolve()
      }
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Mobile → API serveur ; desktop → speechSynthesis avec repli API. */
export async function speakAssistantText(text: string): Promise<void> {
  if (!text.trim()) return

  stopAssistantAudio()

  if (isMobileDevice()) {
    try {
      await speakViaServerTTS(text)
      return
    } catch {
      await unlockMobileAudio()
      await speakText(text, {
        lang: "fr-FR",
        rate: 0.9,
        pitch: 1.0,
        volume: 1.0,
      })
    }
    return
  }

  try {
    await speakText(text, {
      lang: "fr-FR",
      rate: 0.9,
      pitch: 1.0,
      volume: 1.0,
    })
  } catch {
    await speakViaServerTTS(text)
  }
}
