/**
 * TTS mobile — iOS/Android bloquent souvent speechSynthesis.
 * Utilise l'API serveur + élément <audio playsinline>.
 */

"use client"

import { unlockAudio } from "@/ai/voice/tts"
import { cleanTextForSpeech, speakText, stopSpeechSynthesis } from "@/lib/voice-utils"

export function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false
  const ua = navigator.userAgent
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (navigator.maxTouchPoints > 1 && window.innerWidth < 1024)
  )
}

let audioUnlocked = false
let sharedAudio: HTMLAudioElement | null = null

function getSharedAudioElement(): HTMLAudioElement {
  if (!sharedAudio && typeof document !== "undefined") {
    sharedAudio = document.createElement("audio")
    sharedAudio.setAttribute("playsinline", "true")
    sharedAudio.setAttribute("webkit-playsinline", "true")
    sharedAudio.preload = "auto"
    sharedAudio.volume = 1
    sharedAudio.style.cssText =
      "position:fixed;width:0;height:0;opacity:0;pointer-events:none;z-index:-1"
    document.body.appendChild(sharedAudio)
  }
  return sharedAudio!
}

/** À appeler pendant un geste utilisateur (tap, envoi, micro). */
export async function unlockMobileAudio(): Promise<void> {
  if (typeof window === "undefined") return
  if (audioUnlocked) return

  await unlockAudio()

  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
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
  } catch {
    // ignore — unlockAudio may suffice
  }

  audioUnlocked = true
}

function truncateForTTS(text: string, max = 800): string {
  const trimmed = text.trim()
  if (trimmed.length <= max) return trimmed
  const cut = trimmed.substring(0, max)
  const lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"))
  return lastStop > 200 ? cut.substring(0, lastStop + 1) : cut
}

export async function speakViaServerTTS(text: string): Promise<void> {
  const cleaned = truncateForTTS(cleanTextForSpeech(text))
  if (!cleaned) return

  const response = await fetch("/api/tts", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: cleaned, voice: "shimmer", speed: 0.9 }),
  })

  if (!response.ok) {
    throw new Error(`TTS_API_${response.status}`)
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const audio = getSharedAudioElement()

  stopSpeechSynthesis()

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      URL.revokeObjectURL(url)
      audio.onended = null
      audio.onerror = null
    }

    audio.onended = () => {
      cleanup()
      resolve()
    }
    audio.onerror = () => {
      cleanup()
      reject(new Error("AUDIO_PLAYBACK_ERROR"))
    }

    audio.src = url
    audio.load()
    audio.play().catch((err) => {
      cleanup()
      reject(err)
    })
  })
}

/** Mobile → API serveur ; desktop → speechSynthesis avec repli API. */
export async function speakAssistantText(text: string): Promise<void> {
  if (!text.trim()) return

  if (isMobileDevice()) {
    try {
      await speakViaServerTTS(text)
      return
    } catch {
      // Repli navigateur
    }
  }

  await speakText(text, {
    lang: "fr-FR",
    rate: 0.9,
    pitch: 1.0,
    volume: 1.0,
  })
}
