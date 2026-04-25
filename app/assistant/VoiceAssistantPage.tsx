/**
 * Voice Assistant Page
 *
 * Minimal full-screen voice-only assistant experience
 * CLIENT COMPONENT - uses hooks and state
 */

'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '@/frontend/context/AuthContext'
import { Robot3DAvatar } from './Robot3DAvatar'
import { MicButton } from '@/frontend/components/assistant-voice/MicButton'
import { MicPermissionModal } from '@/frontend/components/assistant-voice/MicPermissionModal'
import { createVoiceStateMachine, type VoiceState } from '@/ai/voice/stateMachine'
import { listenOnce, isSTTSupported } from '@/ai/voice/stt'
import { getTTSController, unlockAudio } from '@/ai/voice/tts'
import { askAssistant } from '@/ai/voice/assistant-api'
import { extractShortTextForTTS, cleanTextForTTS } from '@/ai/voice/text-utils'
import '@/frontend/styles/assistant-voice.css'
import '@/app/assistant/assistant-theme.css'

/**
 * Ensure microphone permission
 * Must be called inside user gesture (click handler)
 */
async function ensureMicPermission(): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    // Stop tracks immediately - we just needed permission
    stream.getTracks().forEach(track => track.stop())
    return true
  } catch (error) {
    console.error('Mic permission denied:', error)
    return false
  }
}

export function VoiceAssistantPage() {
  const { student } = useAuth()
  const [state, setState] = useState<VoiceState>('idle')
  const [transcript, setTranscript] = useState('')
  const [answerText, setAnswerText] = useState('')
  const [showPermissionModal, setShowPermissionModal] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ttsBlocked, setTtsBlocked] = useState(false) // Track if TTS is blocked
  const [openaiKeyMissing, setOpenaiKeyMissing] = useState(false) // Track if OpenAI key is missing
  const [autoSpeakEnabled, setAutoSpeakEnabled] = useState(false) // Auto-speak toggle (default OFF until unlocked)
  const [showBlockedBanner, setShowBlockedBanner] = useState(false) // Show banner when blocked
  const [preferServerTTS, setPreferServerTTS] = useState(false) // User preference: use server TTS if explicitly selected
  const [lastTtsApiError, setLastTtsApiError] = useState<{ code: number; message: string } | null>(
    null
  ) // Last API error (429/500)
  const [showApiErrorBanner, setShowApiErrorBanner] = useState(false) // Show banner for API errors

  // Debug info (dev only)
  const [debugInfo, setDebugInfo] = useState<{
    state: VoiceState
    transcriptLength: number
    answerLength: number
    lastError: string | null
    lastApiStatus: number | null
    ttsStatus: 'idle' | 'speaking' | 'error' | 'done' | 'blocked'
    ttsMode: 'api' | 'fallback' | 'none' // Track which TTS method is used
    lastClickAt: number | null
    lastMicPermission: 'granted' | 'denied' | 'unknown'
    lastSttSupport: boolean
    apiProgress: number // 0-100
  }>({
    state: 'idle',
    transcriptLength: 0,
    answerLength: 0,
    lastError: null,
    lastApiStatus: null,
    ttsStatus: 'idle',
    ttsMode: 'none',
    lastClickAt: null,
    lastMicPermission: 'unknown',
    lastSttSupport: false,
    apiProgress: 0,
  })

  const stateMachineRef = useRef(createVoiceStateMachine())
  const ttsControllerRef = useRef(getTTSController())
  const recognitionAbortRef = useRef<(() => void) | null>(null)
  const isUnmountedRef = useRef(false)
  const apiAbortControllerRef = useRef<AbortController | null>(null)
  const isProcessingRef = useRef(false) // Mutex pour empêcher les clics multiples
  const lastSpokenTextRef = useRef<string>('') // Prevent double-speaking
  const isTTSSpeakingRef = useRef(false) // Track if TTS is currently speaking
  const audioRef = useRef<HTMLAudioElement | null>(null) // Audio element for MP3 playback
  const audioUnlockedRef = useRef(false) // Track if audio is unlocked
  const lastAudioUrlRef = useRef<string | null>(null) // Store last audio URL for replay
  const ttsAbortControllerRef = useRef<AbortController | null>(null) // AbortController for TTS requests
  const ttsTextHashRef = useRef<string>('') // Hash of text currently being processed (idempotence)
  const lastProcessedAnswerRef = useRef<string>('') // Track last processed answerText to prevent double calls
  const [ttsMode, setTtsMode] = useState<'api' | 'fallback' | 'none'>('none') // Track TTS mode for UI
  const fallbackCooldownRef = useRef<number>(0) // Timestamp of last fallback failure (cooldown 15s)
  const voicesLoadedRef = useRef(false) // Track if voices are loaded
  const ttsApiCooldownRef = useRef<number>(0) // Timestamp of last API error (cooldown 60s)

  // Check STT support on mount
  useEffect(() => {
    const supported = isSTTSupported()
    setDebugInfo(prev => ({ ...prev, lastSttSupport: supported }))
  }, [])

  // Load audioUnlocked and autoSpeakEnabled from localStorage on mount
  useEffect(() => {
    const storedUnlocked = localStorage.getItem('voiceAssistant_audioUnlocked')
    if (storedUnlocked === 'true') {
      audioUnlockedRef.current = true
      // If audio is unlocked, enable auto-speak by default (unless explicitly disabled)
      const storedAutoSpeak = localStorage.getItem('voiceAssistant_autoSpeakEnabled')
      if (storedAutoSpeak === null || storedAutoSpeak === 'true') {
        // Default to enabled if not set, or respect user preference if set
        setAutoSpeakEnabled(true)
        if (storedAutoSpeak === null) {
          // Save default preference on first load
          localStorage.setItem('voiceAssistant_autoSpeakEnabled', 'true')
        }
      }
    } else {
      // If audio is not unlocked, check for existing preference but don't enable until unlocked
      const storedAutoSpeak = localStorage.getItem('voiceAssistant_autoSpeakEnabled')
      if (storedAutoSpeak === 'true') {
        setAutoSpeakEnabled(true)
      }
    }
  }, [])

  // Wait for voices to be loaded
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return
    }

    const checkVoices = () => {
      const voices = speechSynthesis.getVoices()
      if (voices.length > 0) {
        voicesLoadedRef.current = true
        if (process.env.NODE_ENV === 'development') {
          console.log('[TTS] Voices loaded:', voices.length)
        }
      }
    }

    // Check immediately
    checkVoices()

    // Listen for voiceschanged event
    speechSynthesis.onvoiceschanged = checkVoices

    return () => {
      speechSynthesis.onvoiceschanged = null
    }
  }, [])

  // Check if OpenAI API key is configured (test once on mount, with debounce to avoid 429)
  const hasCheckedKeyRef = useRef(false)
  useEffect(() => {
    // Only check once, even if component remounts (React Strict Mode)
    if (hasCheckedKeyRef.current) {
      return
    }

    const checkOpenAIKey = async () => {
      // Add small delay to avoid rate limit on mount
      await new Promise(resolve => setTimeout(resolve, 500))

      try {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'test' }),
        })

        if (response.status === 500) {
          const errorData = await response.json().catch(() => ({ error: '' }))
          if (
            errorData.error === 'OPENAI_API_KEY missing' ||
            errorData.code === 'OPENAI_API_KEY_MISSING'
          ) {
            setOpenaiKeyMissing(true)
          }
        } else if (response.status === 429) {
          // Quota exceeded - don't set key missing, just log
          if (process.env.NODE_ENV === 'development') {
            console.warn('[checkOpenAIKey] 429 received - quota exceeded, will use fallback')
          }
        }
      } catch (err) {
        // Ignore errors - will be handled during actual TTS
      } finally {
        hasCheckedKeyRef.current = true
      }
    }

    checkOpenAIKey()
  }, [])

  // Update debug info
  useEffect(() => {
    setDebugInfo(prev => ({
      ...prev,
      state,
      transcriptLength: transcript.length,
      answerLength: answerText.length,
      lastError: error,
    }))
  }, [state, transcript, answerText, error])

  // Diagnostic audio: vérifier si tab/OS est muet (defined before speakFallback)
  const getAudioDiagnostics = useCallback(() => {
    const diagnostics: Record<string, any> = {}

    // Check tab muted (if available)
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      diagnostics.audioContextState = audioContext.state
    } catch (e) {
      diagnostics.audioContextError = String(e)
    }

    // Check speechSynthesis
    if ('speechSynthesis' in window) {
      diagnostics.speechSynthesisSupported = true
      diagnostics.speechSynthesisSpeaking = speechSynthesis.speaking
      diagnostics.speechSynthesisPaused = speechSynthesis.paused
      diagnostics.voicesCount = speechSynthesis.getVoices().length
    } else {
      diagnostics.speechSynthesisSupported = false
    }

    // Check HTMLAudioElement
    try {
      const testAudio = new Audio()
      diagnostics.htmlAudioSupported = true
      diagnostics.htmlAudioVolume = testAudio.volume
    } catch (e) {
      diagnostics.htmlAudioError = String(e)
    }

    return diagnostics
  }, [])

  // Robust fallback function using TTS controller (defined before useEffect)
  // CRITICAL: Assumes audioUnlocked is already true (checked before calling)
  const speakFallback = useCallback(
    async (text: string): Promise<void> => {
      // Use the TTS controller which has robust retry logic and error handling
      const tts = ttsControllerRef.current

      // Check if TTS is supported
      if (!tts.isSupported()) {
        throw new Error('SpeechSynthesis is not supported in this browser')
      }

      // CRITICAL: Wait for voices to be loaded (voiceschanged event)
      if (!voicesLoadedRef.current) {
        // Wait up to 2 seconds for voices
        const voicesWaitStart = Date.now()
        while (!voicesLoadedRef.current && Date.now() - voicesWaitStart < 2000) {
          await new Promise(resolve => setTimeout(resolve, 100))
        }
      }

      // Initialize voices if needed
      await tts.initVoices()

      setDebugInfo(prev => ({ ...prev, ttsStatus: 'speaking', ttsMode: 'fallback' }))
      setTtsBlocked(false)

      // CRITICAL: Cancel any ongoing speech before starting new one
      // This prevents overlap and ensures clean state
      // NOTE: We cancel speechSynthesis directly instead of calling tts.stop()
      // because tts.speak() will handle cleanup internally
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel()
        // Wait for cancel to complete
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      // Don't call tts.stop() here - tts.speak() handles it internally

      // Speak using the TTS controller with optimal settings
      // The TTS controller has built-in 700ms timeout for onstart
      // If onstart doesn't fire within 700ms, it will reject with an error
      try {
        const isDev = process.env.NODE_ENV === 'development'
        if (isDev) {
          console.log('[speakFallback] About to call tts.speak()', {
            textLength: text.length,
            textPreview: text.substring(0, 50),
            isSupported: tts.isSupported(),
            text: text.substring(0, 100), // Log more text to see what we're trying to speak
          })
        }

        // CRITICAL: Ensure text is not empty
        if (!text || !text.trim()) {
          if (isDev) {
            console.error('[speakFallback] ❌ Text is empty, cannot speak')
          }
          throw new Error('Text is empty')
        }

        await tts.speak(text.trim(), {
          lang: 'fr-FR',
          volume: 1.0, // Full volume to ensure it's audible
          rate: 1.0, // Normal rate for clearer, more audible speech
          pitch: 1.0, // Normal pitch for clearer, more audible speech
        })
        if (isDev) {
          console.log('[speakFallback] ✅ tts.speak() completed successfully')
        }

        // Success - mark as spoken and done
        lastSpokenTextRef.current = text
        setDebugInfo(prev => ({ ...prev, ttsStatus: 'done' }))
        setTtsBlocked(false)
      } catch (fallbackError) {
        const errorMsg =
          fallbackError instanceof Error ? fallbackError.message : String(fallbackError)

        // Check if it's a blocking error
        const isBlockedError =
          errorMsg.includes('blocked') ||
          errorMsg.includes('onstart never fired') ||
          errorMsg.includes('SpeechSynthesis est bloqué') ||
          errorMsg.includes('onstart timeout')

        if (isBlockedError) {
          // Set a user-friendly error message
          setError(
            "La synthèse vocale est bloquée. Vérifiez que l'onglet n'est pas muet (icône 🔊 dans l'onglet) et que l'audio système est activé."
          )
          setTtsBlocked(true)
          setShowBlockedBanner(true)
          // Set cooldown to prevent immediate retry (15s)
          fallbackCooldownRef.current = Date.now()
          setDebugInfo(prev => ({
            ...prev,
            ttsStatus: 'blocked',
            lastError: errorMsg,
          }))
        } else {
          // Other errors - also set cooldown but shorter (5s)
          fallbackCooldownRef.current = Date.now() - 10000 // 5s cooldown (15s - 10s)
        }

        // Reset spoken text on error to allow retry
        lastSpokenTextRef.current = ''

        // Reduced logging - only log in dev mode and don't use console.error to avoid showing as "issue"
        if (isDev) {
          console.warn('[FALLBACK] Fallback failed (non-critical):', errorMsg)
        }

        // Get diagnostics for error message
        const diagnostics = getAudioDiagnostics()
        const diagnosticsText = Object.entries(diagnostics)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join(', ')

        // Check if error indicates TTS was blocked (onstart never fired)
        const isBlocked =
          errorMsg.includes('onstart never fired') ||
          errorMsg.includes('onstart timeout') ||
          errorMsg.includes('TTS blocked') ||
          errorMsg.includes('tab may be muted') ||
          errorMsg.includes('SpeechSynthesis est bloqué')

        if (isBlocked) {
          setError(
            `❌ Audio bloqué — L'onglet du navigateur est peut-être muet ou l'audio est désactivé.\n\nVérifiez:\n1. L'icône de haut-parleur dans l'onglet n'est pas barrée\n2. Le volume système n'est pas à 0\n3. Les haut-parleurs/casque sont branchés\n\nDiagnostics: ${diagnosticsText}`
          )
        } else {
          setError(
            `❌ Erreur TTS navigateur: ${errorMsg}\n\nDiagnostics: ${diagnosticsText}\n\nVérifiez: onglet non muet + sortie audio + volume système`
          )
        }
        setTtsBlocked(true)
        setDebugInfo(prev => ({ ...prev, ttsStatus: 'error' }))

        throw fallbackError
      }
    },
    [getAudioDiagnostics, setError, setDebugInfo, setTtsBlocked]
  )

  // AUTO-SPEAK: Trigger TTS automatically when answerText changes
  // CRITICAL: Only runs if audioUnlocked AND autoSpeakEnabled (respects browser autoplay policy)
  useEffect(() => {
    const isDev = process.env.NODE_ENV === 'development'

    // CRITICAL GUARD: Never auto-speak without user interaction (browser autoplay policy)
    // Audio MUST be unlocked via user click before any TTS can run
    if (!audioUnlockedRef.current) {
      // Silent return - this is expected behavior until user clicks "Activer la voix"
      return
    }

    // CRITICAL GUARD: Only auto-speak if explicitly enabled
    if (!autoSpeakEnabled) {
      // Silent return - user has disabled auto-speak
      return
    }

    // Early return if no text
    if (!answerText || !answerText.trim()) {
      return
    }

    // Extract text for TTS - use cleaned full text for better voice quality
    // Clean the text first to remove emojis/markdown
    let textToSpeak = cleanTextForTTS(answerText.trim())

    // If cleaning returns empty, use original text (fallback)
    if (!textToSpeak || textToSpeak.length === 0) {
      textToSpeak = answerText.trim()
    }

    // Final check - if still empty, skip TTS
    if (!textToSpeak || textToSpeak.length === 0) {
      return
    }

    // Limit to 500 chars to avoid very long speech (but keep more than 200 for natural flow)
    if (textToSpeak.length > 500) {
      // Find a good stopping point (end of sentence)
      const truncated = textToSpeak.substring(0, 500)
      const lastPeriod = truncated.lastIndexOf('.')
      const lastExclamation = truncated.lastIndexOf('!')
      const lastQuestion = truncated.lastIndexOf('?')
      const lastStop = Math.max(lastPeriod, lastExclamation, lastQuestion)
      if (lastStop > 200) {
        textToSpeak = truncated.substring(0, lastStop + 1)
      } else {
        textToSpeak = truncated
      }
    }

    // Generate hash for idempotence (simple hash function)
    const textHash = textToSpeak
      .split('')
      .reduce((acc: number, char: string) => {
        const hash = (acc << 5) - acc + char.charCodeAt(0)
        return hash & hash
      }, 0)
      .toString(36)

    // IDEMPOTENCE: Check hash AND length to avoid false positives (hash collisions are rare but possible)
    // This ensures we don't block legitimate new text that happens to have the same hash
    if (
      textHash === ttsTextHashRef.current &&
      textToSpeak.length === lastSpokenTextRef.current.length &&
      isTTSSpeakingRef.current
    ) {
      if (isDev) console.log('[AUTO-TTS] Already processing this text (hash + length match)')
      return
    }

    if (isUnmountedRef.current) {
      if (isDev) console.warn('[AUTO-TTS] Component unmounted, skipping')
      return
    }

    // MUTEX: Only abort if text is different AND TTS is actually speaking
    // CRITICAL: Don't abort too aggressively - give requests time to complete
    // Only abort if we have a different text AND the previous request has been running for a while
    if (
      ttsAbortControllerRef.current &&
      lastSpokenTextRef.current !== textToSpeak &&
      isTTSSpeakingRef.current
    ) {
      // Check if we should abort (only if text is really different)
      // Don't abort if the previous request just started (might be the same text being retried)
      if (isDev) {
        console.log('[AUTO-TTS] Different text detected, will abort previous request if needed', {
          previousText: lastSpokenTextRef.current.substring(0, 50),
          newText: textToSpeak.substring(0, 50),
        })
      }
      // Abort the previous request
      ttsAbortControllerRef.current.abort()
      ttsAbortControllerRef.current = null
      // Don't reset isTTSSpeakingRef here - let the new request set it
    } else if (
      ttsAbortControllerRef.current &&
      lastSpokenTextRef.current === textToSpeak &&
      isTTSSpeakingRef.current
    ) {
      // Same text and already speaking - don't abort, let it finish
      if (isDev) {
        console.log('[AUTO-TTS] Same text already being processed, not aborting', {
          text: textToSpeak.substring(0, 50),
        })
      }
      return // Skip if same text is already being processed
    }

    // CRITICAL: Only stop if different text (don't stop if same text)
    if (isTTSSpeakingRef.current && lastSpokenTextRef.current === textToSpeak) {
      if (isDev) console.log('[AUTO-TTS] Same text already speaking, skipping')
      return // Already speaking this text, skip
    }

    // Stop only if different text
    if (isTTSSpeakingRef.current && lastSpokenTextRef.current !== textToSpeak) {
      if (isDev)
        console.log('[AUTO-TTS] Different text, stopping previous TTS before starting new one')
      try {
        if (audioRef.current && !audioRef.current.paused) {
          audioRef.current.pause()
          audioRef.current.currentTime = 0
        }
        ttsControllerRef.current.stop()
      } catch (stopError) {
        // Ignore errors when stopping
      }
    }

    // Set hash BEFORE starting TTS (idempotence)
    ttsTextHashRef.current = textHash

    // CRITICAL GUARD: Never auto-speak if TTS is blocked (prevents infinite retry loop)
    if (ttsBlocked) {
      setShowBlockedBanner(true)
      return
    }

    // CRITICAL GUARD: Check cooldown after fallback failure (15s)
    const now = Date.now()
    const cooldownMs = 15000 // 15 seconds
    if (fallbackCooldownRef.current > 0 && now - fallbackCooldownRef.current < cooldownMs) {
      return
    }

    // CRITICAL: Only auto-speak when in "thinking" state (answer is ready)
    // BUT: Also allow "speaking" state if we need to retry fallback
    // ALSO: Allow "idle" state if answerText is set (fallback for edge cases or after errors)
    // Check if answerText is actually new OR if TTS hasn't spoken yet (allow retry)
    const isNewAnswer = answerText !== lastProcessedAnswerRef.current
    // Check if we've already spoken this exact short text
    const hasSpokenThisText =
      lastSpokenTextRef.current === textToSpeak && isTTSSpeakingRef.current === false
    // Allow TTS in thinking, speaking, or idle states (idle allows retry if TTS failed before)
    const validState =
      state === 'thinking' || state === 'speaking' || (state === 'idle' && answerText.length > 0)
    // CRITICAL: Only block if we've already successfully spoken this exact text AND we're not currently speaking
    // Allow TTS if text hasn't been spoken yet OR if we're currently speaking (retry)
    if (!validState || (hasSpokenThisText && !isTTSSpeakingRef.current)) {
      return
    }

    // Auto-speak the answer using server TTS (MP3) with fallback to SpeechSynthesis
    const speakAnswer = async () => {
      if (isDev) {
        console.log('[AUTO-TTS] speakAnswer() called', {
          textLength: textToSpeak.length,
          textPreview: textToSpeak.substring(0, 50),
          state,
          audioUnlocked: audioUnlockedRef.current,
        })
      }
      // CRITICAL: Check if we're already speaking this exact text (prevent duplicate)
      if (isTTSSpeakingRef.current && lastSpokenTextRef.current === textToSpeak) {
        return
      }

      // Mark as speaking IMMEDIATELY to prevent double-trigger
      isTTSSpeakingRef.current = true
      // textToSpeak is already set in outer scope

      // CRITICAL: Transition from "thinking" or "idle" to "speaking" (valid transition)
      // If state is already "speaking", keep it (allows retry)
      if (state !== 'speaking') {
        if (!stateMachineRef.current.canTransitionTo('speaking')) {
          if (isDev) {
            console.warn(
              '[AUTO-TTS] Cannot transition to speaking from',
              state,
              '- resetting state machine'
            )
          }
          stateMachineRef.current.reset()
        }

        const transitionOk = stateMachineRef.current.transition('speaking')
        if (!transitionOk) {
          if (isDev) {
            console.error('[AUTO-TTS] Failed to transition to speaking')
          }
          isTTSSpeakingRef.current = false
          return
        }

        setState('speaking')
      }
      setDebugInfo(prev => ({ ...prev, ttsStatus: 'speaking' }))

      // CRITICAL: Audio should already be unlocked (checked in useEffect guard)
      // If not, this is a bug - fail silently to prevent browser blocking
      if (!audioUnlockedRef.current) {
        isTTSSpeakingRef.current = false
        return
      }

      // CRITICAL: Cancel any ongoing speech before starting new one
      // This prevents overlap and ensures clean state
      try {
        if ('speechSynthesis' in window) {
          speechSynthesis.cancel()
        }
        if (audioRef.current && !audioRef.current.paused) {
          audioRef.current.pause()
          audioRef.current.currentTime = 0
        }
        ttsControllerRef.current.stop()
        // Wait for cancel to complete
        await new Promise(resolve => setTimeout(resolve, 100))
      } catch (stopError) {
        // Ignore errors when stopping
      }

      try {
        // ENGINE PRIORITY: Use SpeechSynthesis if available and unlocked
        // Only use /api/tts if user explicitly selected "Server TTS" AND no recent API errors
        const canUseSpeechSynthesis =
          'speechSynthesis' in window &&
          audioUnlockedRef.current &&
          ttsControllerRef.current.isSupported()

        // Check API cooldown (60s after 429/500)
        const now = Date.now()
        const apiCooldownMs = 60000 // 60 seconds
        const isApiInCooldown =
          ttsApiCooldownRef.current > 0 && now - ttsApiCooldownRef.current < apiCooldownMs
        const canUseApiTTS =
          preferServerTTS &&
          !isApiInCooldown &&
          (!lastTtsApiError || (lastTtsApiError.code !== 429 && lastTtsApiError.code !== 500))

        // PRIORITY 1: Use SpeechSynthesis if available (unless user explicitly wants server TTS)
        if (canUseSpeechSynthesis && !canUseApiTTS) {
          if (isDev) {
            console.log('[AUTO-TTS] Using SpeechSynthesis fallback', {
              textLength: textToSpeak.length,
              textPreview: textToSpeak.substring(0, 50),
            })
          }
          setDebugInfo(prev => ({ ...prev, ttsMode: 'fallback' }))
          setTtsMode('fallback')
          try {
            await speakFallback(textToSpeak)
            if (isDev) {
              console.log('[AUTO-TTS] ✅ SpeechSynthesis fallback completed successfully')
            }
          } catch (fallbackErr) {
            if (isDev) {
              console.error('[AUTO-TTS] ❌ SpeechSynthesis fallback failed:', fallbackErr)
            }
            throw fallbackErr
          }
          lastSpokenTextRef.current = textToSpeak
          setTtsBlocked(false)
          return // Success - exit early
        }

        // PRIORITY 2: Try server TTS only if user prefers it AND no recent errors
        if (canUseApiTTS) {
          try {
            if (isDev) {
              console.log('[TTS_API] Requesting server TTS (user preference)...', {
                textLength: textToSpeak.length,
                textPreview: textToSpeak.substring(0, 50),
                audioUnlocked: audioUnlockedRef.current,
              })
            }

            setDebugInfo(prev => ({ ...prev, ttsMode: 'api' }))
            setTtsMode('api')

            // Create AbortController for this request
            const abortController = new AbortController()
            ttsAbortControllerRef.current = abortController

            let response: Response
            try {
              response = await fetch('/api/tts', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  text: textToSpeak,
                  voice: 'shimmer', // Soft, warm, charming, professional female voice - very realistic and human-like
                  speed: 0.85, // Slower for very natural, soft, professional, charming speech
                }),
                signal: abortController.signal, // Allow cancellation
              })
            } catch (fetchError: any) {
              // Check if fetch failed due to abort
              if (
                fetchError instanceof Error &&
                (fetchError.name === 'AbortError' || fetchError.message?.includes('aborted'))
              ) {
                // Check if error message contains 429 (sometimes browser shows "ERR_ABORTED 429")
                const errorMsg = String(fetchError.message || '')
                if (errorMsg.includes('429')) {
                  if (isDev) {
                    console.info(
                      '[TTS_API] Request aborted but detected 429 in error - triggering fallback',
                      { errorMessage: errorMsg }
                    )
                  }
                  // Treat as 429 and trigger fallback
                  throw new Error('TTS_QUOTA_EXCEEDED')
                }

                // Check if this is a duplicate request
                const isDuplicateRequest = lastSpokenTextRef.current === textToSpeak

                if (isDuplicateRequest) {
                  if (isDev) {
                    console.log('[TTS_API] Request was aborted during fetch - duplicate request', {
                      errorMessage: errorMsg,
                      textPreview: textToSpeak.substring(0, 50),
                    })
                  }
                  isTTSSpeakingRef.current = false
                  throw new Error('TTS_REQUEST_ABORTED')
                }

                // Not a duplicate - treat as error and trigger fallback
                if (isDev) {
                  console.warn('[TTS_API] Request was aborted during fetch - will use fallback', {
                    errorMessage: errorMsg,
                    textPreview: textToSpeak.substring(0, 50),
                  })
                }
                // Throw a generic error to trigger fallback
                throw new Error('TTS_FETCH_ABORTED')
              }
              // Re-throw other fetch errors
              throw fetchError
            }

            // Check if aborted after fetch
            if (abortController.signal.aborted) {
              const isDuplicateRequest = lastSpokenTextRef.current === textToSpeak

              if (isDuplicateRequest) {
                if (isDev) {
                  console.log('[TTS_API] Request was aborted after fetch - duplicate request')
                }
                isTTSSpeakingRef.current = false
                throw new Error('TTS_REQUEST_ABORTED')
              }

              // Not a duplicate - use fallback
              if (isDev) {
                console.warn('[TTS_API] Request was aborted after fetch - will use fallback')
              }
              throw new Error('TTS_FETCH_ABORTED')
            }

            // Clear abort controller if request succeeded
            ttsAbortControllerRef.current = null

            if (!response || !response.ok) {
              // Log HTTP status and error details - ALWAYS log exact status + JSON body
              let errorData: any = null
              let errorMessage = 'Erreur inconnue'
              let errorCode = 'UNKNOWN_ERROR'
              const status = response?.status ?? 0
              const statusText = response?.statusText ?? 'No response'

              if (response) {
                try {
                  // Clone response to avoid consuming the body
                  const clonedResponse = response.clone()
                  errorData = await clonedResponse.json()
                  errorMessage =
                    errorData?.error || errorData?.message || statusText || 'Erreur inconnue'
                  errorCode = errorData?.code || `HTTP_${status}` || 'UNKNOWN_ERROR'
                } catch (jsonError) {
                  // If JSON parsing fails, try to read as text
                  try {
                    const clonedResponse = response.clone()
                    const textBody = await clonedResponse.text()
                    if (textBody) {
                      errorMessage = textBody.substring(0, 200) // Limit length
                      errorCode = `HTTP_${status || 'UNKNOWN'}`
                    } else {
                      errorMessage = statusText || `HTTP ${status}` || 'Erreur inconnue'
                      errorCode = `HTTP_${status || 'UNKNOWN'}`
                    }
                  } catch (textError) {
                    errorMessage = statusText || `HTTP ${status}` || 'Erreur inconnue'
                    errorCode = `HTTP_${status || 'UNKNOWN'}`
                  }
                  if (isDev) {
                    console.warn('[TTS_API] Failed to parse error JSON:', jsonError)
                  }
                }
              } else {
                errorMessage = 'No response from server'
                errorCode = 'NO_RESPONSE'
              }

              // ALWAYS log exact HTTP status + JSON error body (even in production for debugging)
              const logData: Record<string, any> = {
                httpStatus: status || 0,
                httpStatusText: String(statusText || 'No response'),
                errorMessage: String(errorMessage || 'Unknown error'),
                errorCode: String(errorCode || 'UNKNOWN_ERROR'),
                url: '/api/tts',
                method: 'POST',
                hasResponse: Boolean(response),
              }

              // Always include errorData if available (even if empty, to show structure)
              if (errorData !== null) {
                logData.errorData = errorData
              }

              // Also check for Retry-After header
              if (response) {
                const retryAfter = response.headers.get('Retry-After')
                if (retryAfter) {
                  logData.retryAfter = retryAfter
                }
              }

              // Handle specific errors - trigger fallback for recoverable errors
              // Always throw with error code for consistent handling
              if (response && response.status === 429) {
                // Quota exceeded - set error and cooldown, then fallback to SpeechSynthesis
                const errorMsg = errorMessage || 'Quota TTS dépassé'
                setLastTtsApiError({ code: 429, message: errorMsg })
                setShowApiErrorBanner(true)
                ttsApiCooldownRef.current = Date.now()
                // This is expected and handled gracefully - only log in dev mode
                if (isDev) {
                  console.info(
                    '[TTS_API] Quota exceeded (429) - using browser fallback (expected behavior)',
                    {
                      httpStatus: 429,
                      errorCode,
                      errorMessage,
                      retryAfter: response.headers.get('Retry-After'),
                      errorData,
                      cooldownUntil: new Date(Date.now() + 60000).toISOString(),
                    }
                  )
                }
                throw new Error('TTS_QUOTA_EXCEEDED')
              } else if (response && response.status === 503) {
                // Service unavailable - fallback to SpeechSynthesis
                // Only log in dev mode (expected behavior with fallback)
                if (isDev) {
                  console.info('[TTS_API] Service unavailable (503) - using browser fallback', {
                    httpStatus: 503,
                    errorCode,
                    errorMessage,
                    retryAfter: response.headers.get('Retry-After'),
                    errorData,
                  })
                }
                throw new Error('TTS_SERVER_ERROR')
              } else if (response && response.status === 500) {
                if (
                  errorData?.error === 'OPENAI_API_KEY missing' ||
                  errorCode === 'OPENAI_API_KEY_MISSING'
                ) {
                  // Key missing - fallback to SpeechSynthesis
                  // Only log in dev mode (expected behavior with fallback)
                  if (isDev) {
                    console.info('[TTS_API] OPENAI_API_KEY missing - using browser fallback', {
                      httpStatus: 500,
                      errorCode,
                      errorMessage,
                      errorData,
                    })
                  }
                  throw new Error('OPENAI_API_KEY_MISSING')
                } else if (
                  errorCode === 'TTS_GENERATION_ERROR' ||
                  errorCode === 'TTS_TIMEOUT' ||
                  errorCode === 'TTS_SERVER_ERROR'
                ) {
                  // Generation error, timeout, or server error - fallback to SpeechSynthesis
                  // Only log in dev mode (expected behavior with fallback)
                  if (isDev) {
                    console.info('[TTS_API] TTS error - using browser fallback', {
                      httpStatus: 500,
                      errorCode,
                      errorMessage,
                      errorData,
                    })
                  }
                  throw new Error(`TTS_GENERATION_ERROR: ${errorMessage}`)
                } else {
                  // Other 500 errors - set error and cooldown, then fallback to SpeechSynthesis
                  const errorMsg = errorMessage || 'Erreur serveur TTS'
                  setLastTtsApiError({ code: 500, message: errorMsg })
                  setShowApiErrorBanner(true)
                  ttsApiCooldownRef.current = Date.now()
                  // Log as warning (unexpected error)
                  console.warn('[TTS_API] HTTP 500 - falling back to SpeechSynthesis', {
                    httpStatus: 500,
                    errorCode,
                    errorMessage,
                    errorData,
                    cooldownUntil: new Date(Date.now() + 60000).toISOString(),
                  })
                  throw new Error(`TTS_API_ERROR_500: ${errorMessage}`)
                }
              } else if (response && response.status === 401) {
                // Auth error (including missing key) - fallback to SpeechSynthesis
                if (
                  errorCode === 'OPENAI_API_KEY_MISSING' ||
                  errorData?.error?.includes('OPENAI_API_KEY')
                ) {
                  if (isDev) {
                    console.info(
                      '[TTS_API] OPENAI_API_KEY missing (401) - using browser fallback',
                      {
                        httpStatus: 401,
                        errorCode,
                        errorMessage,
                        errorData,
                      }
                    )
                  }
                  throw new Error('OPENAI_API_KEY_MISSING')
                } else {
                  // Other 401 errors - fallback to SpeechSynthesis
                  if (isDev) {
                    console.info('[TTS_API] Authentication failed (401) - using browser fallback', {
                      httpStatus: 401,
                      errorCode,
                      errorMessage,
                      errorData,
                    })
                  }
                  throw new Error('TTS_AUTH_ERROR')
                }
              } else {
                // Other HTTP errors - fallback to SpeechSynthesis
                // Log as warning (unexpected error)
                console.warn(`[TTS_API] HTTP ${status} - falling back to SpeechSynthesis`, {
                  httpStatus: status,
                  errorCode,
                  errorMessage,
                  errorData,
                })
                throw new Error(`TTS_API_ERROR_${status}: ${errorMessage}`)
              }
            }

            // Get MP3 blob
            const blob = await response.blob()
            const audioUrl = URL.createObjectURL(blob)
            lastAudioUrlRef.current = audioUrl

            if (isDev) {
              console.log('[TTS_API] MP3 received, size:', blob.size)
            }

            // Play audio
            if (!audioRef.current) {
              // Create audio element if it doesn't exist
              const audio = document.createElement('audio')
              audio.preload = 'auto'
              audioRef.current = audio
            }

            audioRef.current.src = audioUrl
            audioRef.current.volume = 0.92 // Softer volume for gentle, professional, charming presence

            // Wait for audio to be ready
            await new Promise<void>((resolve, reject) => {
              if (!audioRef.current) {
                reject(new Error('Audio element not available'))
                return
              }

              const audio = audioRef.current

              const onCanPlay = () => {
                audio.removeEventListener('canplay', onCanPlay)
                audio.removeEventListener('error', onError)
                resolve()
              }

              const onError = () => {
                audio.removeEventListener('canplay', onCanPlay)
                audio.removeEventListener('error', onError)
                reject(new Error('Audio load failed'))
              }

              audio.addEventListener('canplay', onCanPlay)
              audio.addEventListener('error', onError)

              // Timeout after 5 seconds
              setTimeout(() => {
                audio.removeEventListener('canplay', onCanPlay)
                audio.removeEventListener('error', onError)
                reject(new Error('Audio load timeout'))
              }, 5000)
            })

            // Play audio
            try {
              // Add event listeners for logging
              if (audioRef.current) {
                audioRef.current.addEventListener(
                  'play',
                  () => {
                    if (isDev) {
                      console.log('[TTS_API] ✅ audio.play() event fired - audio is playing')
                    }
                    setDebugInfo(prev => ({ ...prev, ttsStatus: 'speaking' }))
                  },
                  { once: true }
                )

                audioRef.current.addEventListener(
                  'ended',
                  () => {
                    if (isDev) {
                      console.log('[TTS_API] ✅ audio.ended() event fired - audio finished')
                    }
                  },
                  { once: true }
                )
              }

              // CRITICAL: Ensure audio is unlocked before playing
              if (!audioUnlockedRef.current) {
                if (isDev) {
                  console.log('[TTS_API] Audio not unlocked, unlocking before play...')
                }
                try {
                  await unlockAudio()
                  audioUnlockedRef.current = true
                } catch (unlockError) {
                  if (isDev) {
                    console.warn('[TTS_API] Audio unlock failed (non-critical):', unlockError)
                  }
                  audioUnlockedRef.current = true // Continue anyway
                }
              }

              // CRITICAL: Ensure audio is unlocked before playing
              if (!audioUnlockedRef.current) {
                if (isDev) {
                  console.log('[TTS_API] Audio not unlocked, unlocking before play...')
                }
                try {
                  await unlockAudio()
                  audioUnlockedRef.current = true
                } catch (unlockError) {
                  if (isDev) {
                    console.warn('[TTS_API] Audio unlock failed (non-critical):', unlockError)
                  }
                  audioUnlockedRef.current = true // Continue anyway
                }
              }

              await audioRef.current.play()

              if (isDev) {
                console.log('[TTS_API] ✅ audio.play() promise resolved - playback started')
              }

              // CRITICAL: Only mark as spoken AFTER audio actually starts playing
              lastSpokenTextRef.current = textToSpeak

              setTtsBlocked(false)
              setDebugInfo(prev => ({ ...prev, ttsStatus: 'speaking' }))

              // Wait for audio to finish
              await new Promise<void>(resolve => {
                if (!audioRef.current) {
                  resolve()
                  return
                }

                const audio = audioRef.current

                const onEnded = () => {
                  audio.removeEventListener('ended', onEnded)
                  audio.removeEventListener('error', onError)
                  resolve()
                }

                const onError = (e: Event) => {
                  audio.removeEventListener('ended', onEnded)
                  audio.removeEventListener('error', onError)
                  if (isDev) {
                    console.error('[TTS_API] Audio playback error:', e)
                  }
                  // Don't reject - audio might have played partially
                  resolve()
                }

                audio.addEventListener('ended', onEnded)
                audio.addEventListener('error', onError)
              })

              if (isDev) {
                console.log('[TTS_API] ✅ Audio playback completed successfully')
              }

              setDebugInfo(prev => ({ ...prev, ttsStatus: 'done' }))
            } catch (playError) {
              // Audio play() was blocked or failed
              const errorMessage =
                playError instanceof Error ? playError.message : String(playError)

              if (isDev) {
                console.error('[TTS_API] ❌ audio.play() failed:', {
                  error: errorMessage,
                  blocked: errorMessage.includes('blocked') || errorMessage.includes('play()'),
                })
              }

              setTtsBlocked(true)
              setError("❌ Audio bloqué — cliquez sur 'Activer l'audio' pour débloquer")
              setDebugInfo(prev => ({ ...prev, ttsStatus: 'blocked' }))

              // Fallback to SpeechSynthesis if audio play blocked
              throw new Error(`AUDIO_PLAY_BLOCKED: ${errorMessage}`)
            }
          } catch (apiError) {
            // Server TTS failed - FALLBACK to SpeechSynthesis
            const errorMessage = apiError instanceof Error ? apiError.message : String(apiError)
            const errorName = apiError instanceof Error ? apiError.name : 'UnknownError'

            // CRITICAL: Check for 429 in error message even if it's an AbortError
            // Sometimes fetch fails with "net::ERR_ABORTED 429" which means the request
            // was aborted but we still got a 429 status before abort
            const isQuotaExceeded =
              errorMessage.includes('TTS_QUOTA_EXCEEDED') ||
              errorMessage.includes('429') ||
              (errorMessage.includes('ERR_ABORTED') && errorMessage.includes('429'))

            // CRITICAL: If request was aborted, still try fallback UNLESS it's a duplicate request
            // Only skip fallback if we're starting a NEW request for the SAME text (duplicate prevention)
            // Otherwise, use fallback to ensure voice always works
            if (
              (errorName === 'AbortError' || errorMessage === 'TTS_REQUEST_ABORTED') &&
              !isQuotaExceeded
            ) {
              // Check if this is a duplicate request (same text being processed again)
              const isDuplicateRequest = lastSpokenTextRef.current === textToSpeak

              if (isDuplicateRequest) {
                if (isDev) {
                  console.log(
                    '[TTS_API] Request aborted - duplicate request for same text, skipping fallback',
                    {
                      errorMessage,
                      textPreview: textToSpeak.substring(0, 50),
                    }
                  )
                }
                isTTSSpeakingRef.current = false
                return // Skip fallback for duplicate requests
              }

              // Not a duplicate - use fallback to ensure voice works
              if (isDev) {
                console.info(
                  '[TTS_API] Request aborted but NOT duplicate - using fallback to ensure voice works',
                  {
                    errorMessage,
                    textPreview: textToSpeak.substring(0, 50),
                  }
                )
              }
              // Continue to fallback below (don't return)
            }

            // Check for 429/500 errors and set cooldown (60s)
            const isServer500 =
              errorMessage.includes('TTS_API_ERROR_500') || errorMessage.includes('500')
            if (isQuotaExceeded || isServer500) {
              const errorCode = isQuotaExceeded ? 429 : 500
              const errorMsg =
                errorMessage || (isQuotaExceeded ? 'Quota TTS dépassé' : 'Erreur serveur TTS')
              setLastTtsApiError({ code: errorCode, message: errorMsg })
              setShowApiErrorBanner(true)
              ttsApiCooldownRef.current = Date.now() // 60s cooldown
            }
            const isKeyMissing = errorMessage.includes('OPENAI_API_KEY_MISSING')
            const isAuthError =
              errorMessage.includes('TTS_AUTH_ERROR') || errorMessage.includes('401')
            const isServerError =
              errorMessage.includes('TTS_SERVER_ERROR') ||
              errorMessage.includes('500') ||
              errorMessage.includes('503')
            const isPlayBlocked = errorMessage.includes('AUDIO_PLAY_BLOCKED')
            const isGenerationError = errorMessage.includes('TTS_GENERATION_ERROR')
            const isFetchAborted = errorMessage.includes('TTS_FETCH_ABORTED')

            // Only log in dev mode for expected errors (429, 503, key missing) - these are handled gracefully
            // Log as info (not warn) since fallback will work
            if (isDev) {
              if (
                isQuotaExceeded ||
                isKeyMissing ||
                isAuthError ||
                (isServerError && errorMessage.includes('503'))
              ) {
                console.info(
                  '[TTS_API] Server TTS unavailable - using browser fallback (expected behavior):',
                  {
                    error: errorMessage,
                    isQuotaExceeded,
                    isKeyMissing,
                    isAuthError,
                    isServerError,
                  }
                )
              } else {
                // Log unexpected errors as warning
                console.warn('[TTS_API] Server TTS failed - falling back to SpeechSynthesis:', {
                  error: errorMessage,
                  isQuotaExceeded,
                  isKeyMissing,
                  isAuthError,
                  isServerError,
                  isPlayBlocked,
                  isGenerationError,
                })
              }
            }

            // Set fallback banner message (only if not already set by API error handler)
            if (!showApiErrorBanner) {
              if (isQuotaExceeded) {
                setError('⚠️ Quota TTS dépassé — utilisation de la voix navigateur')
              } else if (isKeyMissing) {
                setError('⚠️ TTS serveur indisponible — utilisation de la voix navigateur')
              } else if (isAuthError) {
                setError('⚠️ Clé API invalide — utilisation de la voix navigateur')
              } else if (isServerError) {
                setError('⚠️ Erreur serveur — utilisation de la voix navigateur')
              } else if (isPlayBlocked) {
                setError('⚠️ Audio bloqué — utilisation de la voix navigateur')
              }
            }

            // CRITICAL: Fallback to SpeechSynthesis immediately after API error
            // Audio should already be unlocked (checked in useEffect guard)
            if (!audioUnlockedRef.current) {
              isTTSSpeakingRef.current = false
              return
            }

            // Fallback to SpeechSynthesis
            setDebugInfo(prev => ({ ...prev, ttsMode: 'fallback' }))
            setTtsMode('fallback')

            try {
              await speakFallback(textToSpeak)
              // Success - mark as spoken
              lastSpokenTextRef.current = textToSpeak
              setTtsBlocked(false)
            } catch (fallbackError) {
              // Fallback also failed - reset flags to allow retry
              isTTSSpeakingRef.current = false
              lastSpokenTextRef.current = ''
              setTtsBlocked(true)
              setShowBlockedBanner(true)
              // Set cooldown to prevent immediate retry (15s)
              fallbackCooldownRef.current = Date.now()
              throw fallbackError
            }
          } finally {
            // CRITICAL: Always reset speaking flag to allow retry
            // Check if we were aborted - if so, new request might be starting, so don't reset yet
            // But if we finished (success or error), always reset
            const wasAborted = ttsAbortControllerRef.current?.signal.aborted === true
            if (!wasAborted) {
              isTTSSpeakingRef.current = false
            }

            // Return to idle if we're still in speaking state
            if (!isUnmountedRef.current) {
              const currentState = stateMachineRef.current.state
              if (currentState === 'speaking') {
                stateMachineRef.current.reset()
                setState('idle')
                // Release mutex after TTS completes (allows user to click again)
                isProcessingRef.current = false
              }
            }
          }
        }
      } finally {
        // Cleanup: reset speaking flag
        const wasAborted = ttsAbortControllerRef.current?.signal.aborted === true
        if (!wasAborted) {
          isTTSSpeakingRef.current = false
        }
      }
    }

    // CRITICAL: Only call speakAnswer ONCE per answerText change
    // Small delay to ensure answerText is stable (especially for streaming)
    const timeoutId: ReturnType<typeof setTimeout> = setTimeout(() => {
      const currentAnswer = answerText.trim()

      if (!currentAnswer || currentAnswer.length === 0) {
        return
      }

      // Extract short text for comparison
      let shortText = extractShortTextForTTS(currentAnswer, 2)
      if (!shortText || shortText.length === 0) {
        shortText = cleanTextForTTS(currentAnswer)
        if (!shortText || shortText.length === 0) {
          shortText = currentAnswer.substring(0, 200)
        }
      }

      // CRITICAL: Only skip if we're currently speaking THE SAME text
      if (isTTSSpeakingRef.current && lastSpokenTextRef.current === shortText) {
        return
      }

      // If answer hasn't changed AND we've already spoken it successfully, skip
      const hasSpokenSuccessfully =
        lastSpokenTextRef.current === shortText && isTTSSpeakingRef.current === false
      if (currentAnswer === lastProcessedAnswerRef.current && hasSpokenSuccessfully) {
        return
      }

      // Mark as processed (will be reset on error)
      lastProcessedAnswerRef.current = currentAnswer

      if (!isUnmountedRef.current) {
        const isDev = process.env.NODE_ENV === 'development'
        if (isDev) {
          console.log('[AUTO-TTS] Calling speakAnswer() from setTimeout', {
            shortTextLength: shortText.length,
            shortTextPreview: shortText.substring(0, 50),
          })
        }
        speakAnswer().catch(err => {
          if (isDev) {
            console.error('[AUTO-TTS] speakAnswer() failed:', err)
          }
          // CRITICAL: Always reset speaking flag on error to allow retry
          isTTSSpeakingRef.current = false
          // Reset processed flag on error to allow retry (except AbortError)
          if (err instanceof Error && err.name !== 'AbortError') {
            lastProcessedAnswerRef.current = ''
            lastSpokenTextRef.current = ''
          }
        })
      }
    }, 300) // 300ms delay to allow streaming to complete

    return () => {
      clearTimeout(timeoutId)
    }
  }, [answerText, state, autoSpeakEnabled, speakFallback])

  // Cleanup on unmount
  useEffect(() => {
    // IMPORTANT: Reset flags on mount to ensure component is considered mounted
    isUnmountedRef.current = false
    isProcessingRef.current = false

    return () => {
      isUnmountedRef.current = true
      isProcessingRef.current = false // Release mutex on unmount
      if (recognitionAbortRef.current) {
        recognitionAbortRef.current()
      }
      if (apiAbortControllerRef.current) {
        apiAbortControllerRef.current.abort()
      }
      ttsControllerRef.current.stop()

      // Cleanup audio
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
      }
      if (lastAudioUrlRef.current) {
        URL.revokeObjectURL(lastAudioUrlRef.current)
        lastAudioUrlRef.current = null
      }
    }
  }, [])

  // Handle mic click - GUARANTEED TO FIRE
  const handleMicClick = useCallback(async () => {
    const isDev = process.env.NODE_ENV === 'development'

    console.log('[MIC] Click detected!', {
      isProcessing: isProcessingRef.current,
      currentState: state,
      isUnmounted: isUnmountedRef.current,
    })

    // MUTEX: Empêcher les clics multiples
    if (isProcessingRef.current) {
      console.warn('[MIC] Already processing, ignoring click')
      return
    }

    // Double-check unmounted status and reset if it seems wrong
    // (This can happen in React Strict Mode during development)
    if (isUnmountedRef.current) {
      console.warn(
        '[MIC] Component marked as unmounted, but component is mounted. Resetting flag...'
      )
      isUnmountedRef.current = false
      // Continue execution instead of returning
    }

    // Update debug immediately
    const clickTime = Date.now()
    setDebugInfo(prev => ({ ...prev, lastClickAt: clickTime }))

    // Set processing flag IMMEDIATELY
    isProcessingRef.current = true
    console.log('[MIC] Processing flag set to true')

    // Get current state to avoid stale closure issues
    const currentState = state

    if (currentState === 'listening') {
      // Force stop listening
      if (recognitionAbortRef.current) {
        recognitionAbortRef.current()
        recognitionAbortRef.current = null
      }
      isProcessingRef.current = false // Release mutex when stopping
      // Will be handled by the listenOnce promise rejection/resolution
      return
    }

    if (currentState === 'speaking') {
      // Stop speaking (both audio and TTS)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      }
      ttsControllerRef.current.stop()
      isTTSSpeakingRef.current = false
      lastSpokenTextRef.current = '' // Reset to allow re-speaking if needed
      stateMachineRef.current.reset()
      setState('idle')
      setTranscript('')
      setAnswerText('')
      setError(null)
      setDebugInfo(prev => ({ ...prev, ttsStatus: 'idle' }))
      isProcessingRef.current = false // Release mutex when stopping
      return
    }

    // CRITICAL: Unlock audio IMMEDIATELY on user gesture (before any await)
    // This allows TTS to work later after network calls
    // Must be synchronous or fire-and-forget to not block the UI
    if (isDev) {
      console.log('[MIC] 🔓 Unlocking audio...')
    }

    // Unlock AudioContext (fire-and-forget, don't await)
    unlockAudio().catch(err => {
      if (isDev) {
        console.warn('[MIC] unlockAudio() failed (non-critical):', err)
      }
    })

    // Also unlock HTMLAudioElement by playing a silent buffer (fire-and-forget)
    try {
      // Create a silent audio buffer to unlock
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      if (audioContext.state === 'suspended') {
        audioContext.resume().catch(() => {
          // Ignore errors
        })
      }

      // Play silent buffer
      const buffer = audioContext.createBuffer(
        1,
        audioContext.sampleRate * 0.05,
        audioContext.sampleRate
      )
      const source = audioContext.createBufferSource()
      source.buffer = buffer
      source.connect(audioContext.destination)
      source.start(0)
      source.stop(audioContext.currentTime + 0.05)

      // Also try to play a silent audio element
      const silentAudio = new Audio(
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='
      )
      silentAudio.volume = 0
      silentAudio.play().catch(() => {
        // Ignore errors - this is just to unlock
      })

      audioUnlockedRef.current = true

      if (isDev) {
        console.log('[MIC] ✅ Audio unlock initiated (AudioContext + HTMLAudioElement)')
      }
    } catch (err) {
      if (isDev) {
        console.warn('[MIC] HTMLAudioElement unlock failed (non-critical):', err)
      }
      // Continue anyway - unlockAudio() might have worked
      audioUnlockedRef.current = true
    }

    // IMMEDIATE UI FEEDBACK - set state before any async
    console.log("[MIC] Setting state to 'listening'")
    setState('listening')
    stateMachineRef.current.transition('listening')
    setTranscript('')
    setAnswerText('')
    setError(null)
    // Reset TTS tracking for new interaction
    lastSpokenTextRef.current = ''
    isTTSSpeakingRef.current = false

    // Check if online
    if (!navigator.onLine) {
      stateMachineRef.current.transition('offline')
      setState('offline')
      setError('Pas de connexion internet')
      isProcessingRef.current = false // Release mutex
      setTimeout(() => {
        if (!isUnmountedRef.current) {
          stateMachineRef.current.reset()
          setState('idle')
          setError(null)
        }
      }, 3000)
      return
    }

    // Check if STT is supported
    const sttSupported = isSTTSupported()
    setDebugInfo(prev => ({ ...prev, lastSttSupport: sttSupported }))

    if (!sttSupported) {
      if (isDev) console.error('[MIC] STT not supported')
      setError('Reconnaissance vocale non supportée par votre navigateur')
      stateMachineRef.current.transition('error')
      setState('error')
      isProcessingRef.current = false // Release mutex
      setTimeout(() => {
        if (!isUnmountedRef.current) {
          stateMachineRef.current.reset()
          setState('idle')
          setError(null)
        }
      }, 3000)
      return
    }

    // Request microphone permission (inside click handler - user gesture required)
    let hasPermission = false
    try {
      hasPermission = await ensureMicPermission()
    } catch (permissionError) {
      if (isDev) console.error('[MIC] Permission error:', permissionError)
      isProcessingRef.current = false // Release mutex
      return
    }

    if (!hasPermission) {
      if (isDev) console.error('[MIC] permission denied')
      setDebugInfo(prev => ({ ...prev, lastMicPermission: 'denied' }))
      setShowPermissionModal(true)
      stateMachineRef.current.transition('error')
      setState('error')
      setError('Accès au microphone refusé')
      isProcessingRef.current = false // Release mutex
      setTimeout(() => {
        if (!isUnmountedRef.current) {
          stateMachineRef.current.reset()
          setState('idle')
          setError(null)
        }
      }, 3000)
      return
    }

    setDebugInfo(prev => ({ ...prev, lastMicPermission: 'granted' }))

    // Start listening
    try {
      // Create abort function
      let aborted = false
      recognitionAbortRef.current = () => {
        aborted = true
      }

      // Listen once with silence detection
      let finalTranscript: string
      try {
        finalTranscript = await listenOnce('fr-FR', (interim: string) => {
          if (!isUnmountedRef.current && !aborted) {
            setTranscript(interim)
          }
        })
      } catch (listenError) {
        if (isDev) console.error('[MIC] listenOnce ERROR:', listenError)
        recognitionAbortRef.current = null
        throw listenError
      }

      // Check if aborted
      if (aborted || isUnmountedRef.current) {
        recognitionAbortRef.current = null
        isProcessingRef.current = false // Release mutex when aborted
        return
      }

      recognitionAbortRef.current = null

      // Check transcript length
      if (!finalTranscript || finalTranscript.trim().length < 2) {
        setError("Je n'ai rien entendu")
        stateMachineRef.current.transition('error')
        setState('error')
        isProcessingRef.current = false // Release mutex
        setTimeout(() => {
          if (!isUnmountedRef.current) {
            stateMachineRef.current.reset()
            setState('idle')
            setError(null)
            setTranscript('')
          }
        }, 2000)
        return
      }

      // Transcribing state
      stateMachineRef.current.transition('transcribing')
      setState('transcribing')
      setTranscript(finalTranscript)

      // Thinking state
      stateMachineRef.current.transition('thinking')
      setState('thinking')

      // Call assistant API with timeout
      let answer: string
      let cleanAnswer: string
      let progressInterval: NodeJS.Timeout | null = null
      try {
        // Create abort controller for API call
        apiAbortControllerRef.current = new AbortController()

        // Progress tracking
        const startTime = Date.now()
        progressInterval = setInterval(() => {
          if (!isUnmountedRef.current) {
            const elapsed = Date.now() - startTime
            const progress = Math.min(95, (elapsed / 20000) * 100) // Max 95% until complete (20s timeout)
            setDebugInfo(prev => ({ ...prev, apiProgress: progress }))
          }
        }, 500)

        if (isDev) {
          console.log('[MIC] Calling askAssistant API', {
            transcript: finalTranscript,
            transcriptLength: finalTranscript.length,
          })
        }

        answer = await askAssistant(finalTranscript, {
          timeout: 20000, // 20s timeout (optimized for faster feedback)
          signal: apiAbortControllerRef.current.signal,
          onChunk: (chunk: string) => {
            // Update answer progressively during streaming (chunk is already sanitized)
            if (!isUnmountedRef.current) {
              if (isDev) {
                console.log('[MIC] Received chunk', {
                  chunkLength: chunk.length,
                  chunkPreview: chunk.substring(0, 50),
                })
              }
              setAnswerText(prev => {
                const newText = prev + chunk
                return newText
              })
            }
          },
        })

        if (isDev) {
          console.log('[MIC] API call completed', {
            answerLength: answer?.length || 0,
            answerPreview: answer?.substring(0, 100) || 'empty',
          })
        }

        // Clear progress interval and set to 100%
        if (progressInterval) {
          clearInterval(progressInterval)
          progressInterval = null
        }
        if (!isUnmountedRef.current) {
          setDebugInfo(prev => ({ ...prev, apiProgress: 100, lastApiStatus: 200 }))
        }

        // Clear abort controller
        apiAbortControllerRef.current = null

        // Ensure we have an answer (should already be sanitized from askAssistant)
        if (!answer || answer.trim().length === 0) {
          if (isDev) console.warn('[MIC] Empty answer from API, using fallback')
          answer = "Désolé, je n'ai pas pu générer de réponse."
        }

        // Final sanitization to ensure no JSON artifacts
        // askAssistant already returns clean text, but double-check
        const { sanitizeForTTS } = await import('@/ai/voice/tts')
        cleanAnswer = sanitizeForTTS(answer.trim())

        // CRITICAL: Ensure answer doesn't contain JSON artifacts
        if (
          cleanAnswer.includes('timestamp') ||
          (cleanAnswer.includes('{') && cleanAnswer.includes('}'))
        ) {
          if (isDev) {
            console.error('[MIC] BUG: Answer still contains JSON artifacts after sanitization!')
          }
          // Try to extract just the text part
          const lines = cleanAnswer.split('\n')
          cleanAnswer = lines
            .filter(
              line => !line.includes('timestamp') && !line.includes('{') && !line.includes('}')
            )
            .join(' ')
            .trim()
        }

        if (isDev) {
          console.log('[MIC] Answer sanitized', {
            originalLength: answer.length,
            cleanLength: cleanAnswer.length,
            cleanPreview: cleanAnswer.substring(0, 100),
          })
        }

        // CRITICAL: Set final answer (in case streaming didn't update it)
        // This is the REAL answer text that will be displayed and spoken
        if (!isUnmountedRef.current) {
          setAnswerText(cleanAnswer)
          setDebugInfo(prev => ({ ...prev, answerLength: cleanAnswer.length }))

          // Log the answer that will be used for UI and TTS
          if (isDev) {
            console.info('ANSWER_TEXT_USED_FOR_UI:', cleanAnswer)
            console.info('ANSWER_TEXT_USED_FOR_TTS:', cleanAnswer)
          }
        }
      } catch (apiError) {
        apiAbortControllerRef.current = null

        // Clear progress interval on error
        if (progressInterval) {
          clearInterval(progressInterval)
          progressInterval = null
        }

        if (isDev) {
          console.error('[MIC] Chat API error:', {
            errorName: apiError instanceof Error ? apiError.name : 'Unknown',
            errorMessage: apiError instanceof Error ? apiError.message : String(apiError),
            errorStack: apiError instanceof Error ? apiError.stack?.substring(0, 200) : undefined,
          })
        }

        const errorMessage =
          apiError instanceof Error
            ? apiError.message
            : "Erreur lors de la communication avec l'assistant."

        // CRITICAL: Set answerText with error message so TTS can speak it
        // This ensures the user hears what went wrong, not just sees it
        const errorAnswerText =
          errorMessage.includes('timeout') || errorMessage.includes('trop de temps')
            ? 'Désolé, le serveur met trop de temps à répondre. Veuillez réessayer.'
            : errorMessage.includes('aborted') || errorMessage.includes('annulé')
              ? 'La requête a été annulée. Veuillez réessayer.'
              : "Désolé, une erreur s'est produite. Veuillez réessayer."

        setError(errorMessage)
        setAnswerText(errorAnswerText) // CRITICAL: Set answerText so TTS can speak the error
        setDebugInfo(prev => ({
          ...prev,
          lastError: errorMessage,
          lastApiStatus: null,
          apiProgress: 0,
          answerLength: errorAnswerText.length,
        }))

        // Transition to thinking state so auto-TTS can trigger
        stateMachineRef.current.transition('thinking')
        setState('thinking')

        // Don't release mutex yet - let TTS complete first
        // The mutex will be released when TTS finishes

        // Auto-TTS will trigger because answerText is now set
        // After TTS completes, return to idle
        // This is handled by the auto-TTS useEffect and the finally block
      }

      // Check if unmounted
      if (isUnmountedRef.current) {
        isProcessingRef.current = false // Release mutex if unmounted
        return
      }

      // CRITICAL: Stay in "thinking" state so auto-TTS useEffect can trigger
      // The useEffect will transition to "speaking" when it starts TTS
      // DO NOT transition to "speaking" here - let the useEffect handle it

      if (isDev) {
        console.log('[MIC] ✅ Answer ready, setting answerText - auto-TTS will trigger', {
          answerLength: cleanAnswer.length,
          answerPreview: cleanAnswer.substring(0, 100),
          currentState: 'thinking',
        })
      }

      // Set answerText - this will trigger the auto-TTS useEffect
      setAnswerText(cleanAnswer)

      // The auto-TTS useEffect will:
      // 1. Detect answerText change + state === "thinking"
      // 2. Transition to "speaking"
      // 3. Call speakAnswer()
      // 4. Return to "idle" when done
      // 5. Release mutex

      // DO NOT release mutex here - wait for TTS to complete
      // The mutex will be released in the finally block of speakAnswer
    } catch (error) {
      recognitionAbortRef.current = null

      if (isUnmountedRef.current) return

      // Handle "no-speech" silently FIRST (normal case, not an error)
      if (
        error instanceof Error &&
        (error.message === 'no-speech' ||
          error.message.includes('no-speech') ||
          (error as any).isNoSpeech)
      ) {
        if (isDev) {
          console.log('[MIC] No speech detected (normal case - not an error)')
        }
        // Don't show error modal for no-speech, just return to idle
        stateMachineRef.current.reset()
        setState('idle')
        setError(null)
        setTranscript('')
        setAnswerText('')
        setDebugInfo(prev => ({
          ...prev,
          lastError: 'no-speech',
        }))
        isProcessingRef.current = false // Release mutex
        // Show message briefly then clear
        setTimeout(() => {
          if (!isUnmountedRef.current) {
            setError(null)
          }
        }, 2000)
        return // Exit early, don't show error state
      }

      // Log other errors (not no-speech)
      if (isDev) console.error('[MIC] Voice recognition error:', error)

      let errorMessage = 'Erreur lors de la reconnaissance vocale'
      if (error instanceof Error) {
        if (error.message.includes('not-allowed') || error.message.includes('refusé')) {
          errorMessage = 'Accès au microphone refusé'
          setShowPermissionModal(true)
        } else {
          errorMessage = error.message
        }
      }

      setError(errorMessage)
      setDebugInfo(prev => ({
        ...prev,
        lastError: errorMessage,
      }))
      stateMachineRef.current.transition('error')
      setState('error')

      // Release mutex on error
      isProcessingRef.current = false

      setTimeout(() => {
        if (!isUnmountedRef.current) {
          stateMachineRef.current.reset()
          setState('idle')
          setError(null)
          setTranscript('')
          setAnswerText('')
        }
      }, 3000)
    } finally {
      // Always release mutex
      isProcessingRef.current = false
    }
  }, [
    state,
    setState,
    setTranscript,
    setAnswerText,
    setError,
    setDebugInfo,
    setShowPermissionModal,
  ])

  // Get status text
  const getStatusText = (): string => {
    switch (state) {
      case 'idle':
        return 'Appuyez sur le micro pour parler'
      case 'listening':
        return 'Je vous écoute...'
      case 'transcribing':
        return 'Transcription...'
      case 'thinking':
        return 'Je réfléchis...'
      case 'speaking':
        return 'Je réponds...'
      case 'error':
        return error || 'Erreur'
      case 'offline':
        return 'Hors ligne'
      default:
        return ''
    }
  }

  // Test audio function (beep + OpenAI TTS + fallback + diagnostics)
  const testAudio = useCallback(async () => {
    const isDev = process.env.NODE_ENV === 'development'
    const testText = 'Test audio'

    try {
      // 1. Beep WebAudio
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      await audioContext.resume()

      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.value = 440 // A4 note
      oscillator.type = 'sine'

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)

      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.3)

      if (isDev) {
        console.log('[TEST_AUDIO] ✅ Beep WebAudio played')
      }

      // 2. Test OpenAI TTS first
      await new Promise(resolve => setTimeout(resolve, 400)) // Wait for beep to finish

      try {
        const startTime = Date.now()
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: testText, voice: 'shimmer', speed: 0.85 }),
        })

        const duration = Date.now() - startTime
        const cacheHeader = response.headers.get('X-TTS-Cache') || 'MISS'

        if (response.ok) {
          const blob = await response.blob()
          const audioUrl = URL.createObjectURL(blob)

          if (!audioRef.current) {
            const audio = document.createElement('audio')
            audio.preload = 'auto'
            audioRef.current = audio
          }

          audioRef.current.src = audioUrl
          await audioRef.current.play()

          await new Promise<void>(resolve => {
            if (!audioRef.current) {
              resolve()
              return
            }
            const onEnded = () => {
              audioRef.current?.removeEventListener('ended', onEnded)
              URL.revokeObjectURL(audioUrl)
              resolve()
            }
            audioRef.current.addEventListener('ended', onEnded, { once: true })
          })

          const diagnostics = getAudioDiagnostics()
          setError(
            `✅ OpenAI TTS OK (cache ${cacheHeader}, ${duration}ms)\n\nDiagnostics:\n${Object.entries(
              diagnostics
            )
              .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
              .join('\n')}`
          )
          setTimeout(() => setError(null), 5000)
          return
        } else {
          const errorData = await response.json().catch(() => ({}))
          const errorCode = errorData.code || 'UNKNOWN'

          if (
            errorCode === 'OPENAI_API_KEY_MISSING' ||
            errorCode === 'TTS_QUOTA_EXCEEDED' ||
            response.status === 429 ||
            response.status === 503
          ) {
            // Fallback to SpeechSynthesis
            if (isDev) {
              console.log('[TEST_AUDIO] OpenAI TTS failed, using fallback:', errorCode)
            }
            throw new Error(`FALLBACK: ${errorCode}`)
          } else {
            throw new Error(`TTS failed: ${errorCode}`)
          }
        }
      } catch (ttsError) {
        const errorMessage = ttsError instanceof Error ? ttsError.message : String(ttsError)

        // If it's a fallback trigger, use SpeechSynthesis
        if (errorMessage.includes('FALLBACK:')) {
          // Cancel any ongoing speech
          if ('speechSynthesis' in window) {
            speechSynthesis.cancel()
            await new Promise(resolve => setTimeout(resolve, 100))
          }

          const tts = ttsControllerRef.current
          await tts.initVoices()
          await tts.speak(testText, {
            lang: 'fr-FR',
            volume: 1.0,
            rate: 0.85,
            pitch: 0.98,
          })
          setError('✅ Test audio réussi (voix navigateur)')
          setTimeout(() => setError(null), 3000)
          return
        }

        throw ttsError
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err)
      const diagnostics = getAudioDiagnostics()
      console.error('[TEST_AUDIO] Failed:', err)
      setError(
        `❌ Test audio échoué: ${errorMessage}\n\nDiagnostics:\n${Object.entries(diagnostics)
          .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
          .join('\n')}`
      )
      setTimeout(() => setError(null), 5000)
    }
  }, [getAudioDiagnostics, setError])

  const isDev = process.env.NODE_ENV === 'development'

  if (!student) {
    return (
      <div className="voice-assistant-page flex min-h-screen items-center justify-center">
        <div className="space-y-4 px-4 text-center">
          <p className="assistant-text-primary text-xl font-semibold">
            Veuillez vous connecter pour utiliser l'assistant.
          </p>
          <p className="assistant-text-secondary text-sm">Redirection en cours...</p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="assistant-theme voice-assistant-page relative z-10 min-h-screen"
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        minHeight: '100vh',
      }}
    >
      {/* Banner: OpenAI API Key Missing */}
      {openaiKeyMissing && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="assistant-glass-elevated fixed top-0 right-0 left-0 z-50 border-b border-yellow-500/30 px-4 py-3 shadow-xl"
        >
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
            <div>
              <p className="assistant-text-primary font-semibold">
                ⚠️ TTS indisponible: clé OpenAI manquante
              </p>
              <p className="assistant-text-secondary mt-1 text-sm">
                Ajoutez{' '}
                <code className="assistant-glass rounded px-2 py-1 text-[#8bca84]">
                  OPENAI_API_KEY=sk-...
                </code>{' '}
                dans{' '}
                <code className="assistant-glass rounded px-2 py-1 text-[#8bca84]">.env.local</code>{' '}
                puis redémarrez le serveur.
              </p>
            </div>
            <button
              onClick={() => setOpenaiKeyMissing(false)}
              className="assistant-text-secondary hover:assistant-text-primary font-semibold transition-colors"
            >
              ✕
            </button>
          </div>
        </motion.div>
      )}

      {/* Hidden audio element for MP3 playback */}
      <audio
        ref={audioRef}
        preload="auto"
        playsInline
        onEnded={() => {
          // Cleanup audio URL when finished
          if (lastAudioUrlRef.current) {
            URL.revokeObjectURL(lastAudioUrlRef.current)
            lastAudioUrlRef.current = null
          }
        }}
        style={{ display: 'none' }}
      />

      {/* Main content */}
      <div className="relative z-20 flex h-full flex-col items-center justify-center gap-12 px-4">
        {/* Robot Orb */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Robot3DAvatar
            state={state}
            audioRef={audioRef}
            ttsStatus={
              debugInfo.ttsStatus === 'speaking'
                ? 'speaking'
                : debugInfo.ttsStatus === 'done'
                  ? 'done'
                  : 'idle'
            }
          />
        </motion.div>

        {/* Status text - Premium glass card */}
        <motion.div
          key={state}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="assistant-glass-elevated mx-auto max-w-3xl space-y-4 p-6 text-center"
        >
          <p className="assistant-text-primary text-2xl font-semibold">{getStatusText()}</p>

          {/* Small transcript */}
          {transcript && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="assistant-text-secondary mx-auto max-w-2xl text-sm"
            >
              {transcript}
            </motion.p>
          )}

          {/* Answer text (always visible when available) - Premium blue accent */}
          {answerText && (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="assistant-text-accent mx-auto mt-4 max-w-2xl text-base leading-relaxed"
            >
              {answerText}
            </motion.p>
          )}

          {/* API Error Banner */}
          {showApiErrorBanner && lastTtsApiError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="assistant-glass-elevated mx-auto mt-4 max-w-2xl rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4 text-center"
            >
              <p className="assistant-text-primary mb-2 text-sm font-semibold">
                Audio serveur indisponible
              </p>
              <p className="assistant-text-secondary mb-3 text-xs">
                {lastTtsApiError.code === 429
                  ? 'Quota TTS dépassé'
                  : lastTtsApiError.code === 500
                    ? 'Erreur serveur'
                    : 'Erreur API'}{' '}
                — Utilisation de la voix du navigateur.
              </p>
              <button
                onClick={() => setShowApiErrorBanner(false)}
                className="assistant-text-secondary text-xs underline hover:no-underline"
              >
                Masquer
              </button>
            </motion.div>
          )}

          {/* Blocked Banner */}
          {showBlockedBanner && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="assistant-glass-elevated mx-auto mt-4 max-w-2xl rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center"
            >
              <p className="assistant-text-primary mb-2 text-sm font-semibold">
                Synthèse vocale bloquée
              </p>
              <p className="assistant-text-secondary mb-3 text-xs">
                Cliquez sur "Activer la voix" pour débloquer la synthèse vocale.
              </p>
              <button
                onClick={() => setShowBlockedBanner(false)}
                className="assistant-text-secondary text-xs underline hover:no-underline"
              >
                Masquer
              </button>
            </motion.div>
          )}

          {/* Activate Voice Button - Always visible if not unlocked */}
          {!audioUnlockedRef.current && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6"
            >
              <button
                onClick={async () => {
                  const isDev = process.env.NODE_ENV === 'development'
                  if (isDev) {
                    console.log("[AUTO-TTS] User clicked 'Activer la voix'")
                  }
                  try {
                    // Unlock audio
                    await unlockAudio()
                    audioUnlockedRef.current = true
                    setAutoSpeakEnabled(true)
                    setTtsBlocked(false)
                    setShowBlockedBanner(false)
                    setError(null)
                    // Save to localStorage
                    localStorage.setItem('voiceAssistant_audioUnlocked', 'true')
                    localStorage.setItem('voiceAssistant_autoSpeakEnabled', 'true')
                    if (isDev) {
                      console.log('[AUTO-TTS] ✅ Audio unlocked and auto-speak enabled')
                    }
                  } catch (err) {
                    if (isDev) {
                      console.error('[AUTO-TTS] Failed to unlock audio:', err)
                    }
                    setError(
                      "Impossible d'activer la voix. Vérifiez les permissions du navigateur."
                    )
                  }
                }}
                className="assistant-btn-primary rounded-lg px-6 py-3 font-semibold"
              >
                🔊 Activer la voix
              </button>
            </motion.div>
          )}

          {/* Auto-speak Toggle - Only visible if unlocked */}
          {audioUnlockedRef.current && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 flex items-center justify-center gap-3"
            >
              <label className="assistant-text-primary flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={autoSpeakEnabled}
                  onChange={e => {
                    const newValue = e.target.checked
                    setAutoSpeakEnabled(newValue)
                    // Save to localStorage
                    localStorage.setItem('voiceAssistant_autoSpeakEnabled', String(newValue))
                  }}
                  className="h-4 w-4 cursor-pointer rounded border-gray-300 text-blue-500 focus:ring-2 focus:ring-blue-500"
                />
                <span>Lecture vocale automatique</span>
              </label>
            </motion.div>
          )}

          {/* Audio Status - Premium badge */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="assistant-glass mt-4 inline-block rounded-full px-4 py-2 text-sm"
          >
            {audioUnlockedRef.current ? (
              <>
                <span className="assistant-text-accent">Audio: activé ✅</span>
                {autoSpeakEnabled && (
                  <span className="assistant-text-accent ml-2">• Auto-speak ON</span>
                )}
                {!autoSpeakEnabled && (
                  <span className="assistant-text-muted ml-2">• Auto-speak OFF</span>
                )}
              </>
            ) : (
              <span style={{ color: 'var(--asst-status-error)' }}>Audio: bloqué 🔒</span>
            )}
            {/* Fallback indicator hidden per user request */}
            {/* {ttsMode === "fallback" && (
              <span className="text-yellow-400 ml-1">• Fallback navigateur ⚠️</span>
            )} */}
          </motion.div>
        </motion.div>

        {/* Test Audio Button + Mic Button */}
        <div className="flex flex-col items-center gap-4">
          {/* Test Audio Button - Premium glass style */}
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={testAudio}
            className="assistant-glass assistant-text-primary rounded-lg border border-[#5bb450]/30 px-4 py-2 text-sm font-medium transition-all hover:scale-105"
          >
            🔊 Test son
          </motion.button>

          {/* Mic Button - GUARANTEED CLICKABLE */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="relative z-50"
          >
            <MicButton
              state={state}
              onClick={() => {
                handleMicClick().catch(error => {
                  // Release mutex on error
                  isProcessingRef.current = false
                  setError('Erreur: ' + (error instanceof Error ? error.message : String(error)))
                  setState('error')
                })
              }}
              disabled={state === 'offline'}
            />
          </motion.div>
        </div>
      </div>

      {/* Permission Modal */}
      <MicPermissionModal
        isOpen={showPermissionModal}
        onClose={() => setShowPermissionModal(false)}
        onRetry={handleMicClick}
      />
    </div>
  )
}
