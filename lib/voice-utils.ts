/**
 * Utilitaires pour le chat vocal
 * 
 * Gère la reconnaissance vocale (speech-to-text) et la synthèse vocale (text-to-speech)
 * Compatible avec les navigateurs modernes
 */

/**
 * Interface pour la reconnaissance vocale
 */
export interface SpeechRecognitionResult {
  transcript: string
  confidence: number
}

/**
 * Interface pour les options de synthèse vocale
 */
export interface SpeechSynthesisOptions {
  lang?: string
  pitch?: number
  rate?: number
  volume?: number
  voice?: SpeechSynthesisVoice
}

/**
 * Vérifie si la reconnaissance vocale est supportée
 */
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false
  
  return (
    "SpeechRecognition" in window ||
    "webkitSpeechRecognition" in window
  )
}

/**
 * Vérifie si la synthèse vocale est supportée
 */
export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === "undefined") return false
  
  return "speechSynthesis" in window
}

/**
 * Obtient l'API de reconnaissance vocale du navigateur
 */
function getSpeechRecognition(): any {
  if (typeof window === "undefined") return null
  
  const SpeechRecognition = 
    (window as any).SpeechRecognition || 
    (window as any).webkitSpeechRecognition
  
  return SpeechRecognition || null
}

/**
 * Crée une instance de reconnaissance vocale
 */
export function createSpeechRecognition(): any {
  const SpeechRecognitionClass = getSpeechRecognition()
  if (!SpeechRecognitionClass) return null
  
  const recognition = new SpeechRecognitionClass()
  
  // Configuration par défaut
  recognition.continuous = false
  recognition.interimResults = false
  recognition.lang = "fr-FR"
  
  return recognition
}

/**
 * Écoute la voix de l'utilisateur et retourne le texte transcrit
 * 
 * @param lang Langue de reconnaissance (défaut: "fr-FR")
 * @param onInterim Callback pour les résultats intermédiaires
 * @returns Promise avec le texte transcrit
 */
export function listenToSpeech(
  lang: string = "fr-FR",
  onInterim?: (text: string) => void
): Promise<SpeechRecognitionResult> {
  return new Promise((resolve, reject) => {
    const recognition = createSpeechRecognition()
    
    if (!recognition) {
      reject(new Error("Reconnaissance vocale non supportée par votre navigateur"))
      return
    }
    
    recognition.lang = lang
    recognition.continuous = false
    recognition.interimResults = !!onInterim
    
    let finalTranscript = ""
    let maxConfidence = 0
    
    recognition.onresult = (event: any) => {
      let interimTranscript = ""
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        const confidence = event.results[i][0].confidence || 0.8
        
        if (event.results[i].isFinal) {
          finalTranscript += transcript
          maxConfidence = Math.max(maxConfidence, confidence)
        } else {
          interimTranscript += transcript
        }
      }
      
      if (onInterim && interimTranscript) {
        onInterim(interimTranscript)
      }
      
      if (finalTranscript) {
        resolve({
          transcript: finalTranscript.trim(),
          confidence: maxConfidence,
        })
      }
    }
    
    recognition.onerror = (event: any) => {
      let errorMessage = "Erreur lors de la reconnaissance vocale"
      
      switch (event.error) {
        case "no-speech":
          errorMessage = "Aucune parole détectée. Veuillez réessayer."
          break
        case "audio-capture":
          errorMessage = "Impossible d'accéder au microphone. Vérifiez les permissions."
          break
        case "not-allowed":
          errorMessage = "Accès au microphone refusé. Veuillez autoriser l'accès."
          break
        case "network":
          errorMessage = "Erreur réseau lors de la reconnaissance vocale."
          break
        case "aborted":
          errorMessage = "Reconnaissance vocale interrompue."
          break
        default:
          errorMessage = `Erreur: ${event.error}`
      }
      
      reject(new Error(errorMessage))
    }
    
    recognition.onend = () => {
      if (!finalTranscript) {
        reject(new Error("Aucune parole détectée"))
      }
    }
    
    try {
      recognition.start()
    } catch (error) {
      reject(new Error("Impossible de démarrer la reconnaissance vocale"))
    }
  })
}

/**
 * Arrête la reconnaissance vocale en cours
 */
export function stopSpeechRecognition(): void {
  const recognition = createSpeechRecognition()
  if (recognition) {
    try {
      recognition.stop()
    } catch (error) {
      // Ignore les erreurs si la reconnaissance n'est pas active
    }
  }
}

/**
 * Nettoie le texte pour améliorer la prononciation
 * Enlève le markdown, corrige les abréviations, etc.
 */
export function cleanTextForSpeech(text: string): string {
  let cleaned = text
  
  // Enlever le markdown (**, *, #, etc.)
  cleaned = cleaned.replace(/\*\*(.*?)\*\*/g, '$1') // **texte** -> texte
  cleaned = cleaned.replace(/\*(.*?)\*/g, '$1') // *texte* -> texte
  cleaned = cleaned.replace(/#{1,6}\s+/g, '') // # Titre -> Titre
  cleaned = cleaned.replace(/`(.*?)`/g, '$1') // `code` -> code
  
  // Remplacer les emojis par leur description
  cleaned = cleaned.replace(/👋/g, 'bonjour')
  cleaned = cleaned.replace(/📋/g, 'liste')
  cleaned = cleaned.replace(/📅/g, 'calendrier')
  cleaned = cleaned.replace(/💡/g, 'conseil')
  cleaned = cleaned.replace(/⚠️/g, 'attention')
  cleaned = cleaned.replace(/✅/g, 'validé')
  cleaned = cleaned.replace(/📄/g, 'document')
  cleaned = cleaned.replace(/📊/g, 'statistiques')
  cleaned = cleaned.replace(/⚡/g, 'urgent')
  cleaned = cleaned.replace(/📚/g, 'livre')
  cleaned = cleaned.replace(/🎓/g, 'diplôme')
  cleaned = cleaned.replace(/💼/g, 'travail')
  cleaned = cleaned.replace(/📝/g, 'note')
  cleaned = cleaned.replace(/👥/g, 'groupe')
  cleaned = cleaned.replace(/⚖️/g, 'jury')
  cleaned = cleaned.replace(/📧/g, 'email')
  cleaned = cleaned.replace(/📞/g, 'téléphone')
  cleaned = cleaned.replace(/🔧/g, 'réparation')
  cleaned = cleaned.replace(/🚀/g, '')
  
  // Corriger les abréviations courantes
  cleaned = cleaned.replace(/\bS1\b/gi, 'semestre un')
  cleaned = cleaned.replace(/\bS2\b/gi, 'semestre deux')
  cleaned = cleaned.replace(/\bPFE\b/gi, 'projet de fin d\'études')
  cleaned = cleaned.replace(/\bCC\b/gi, 'contrôle continu')
  cleaned = cleaned.replace(/\bIT\b/gi, 'informatique')
  cleaned = cleaned.replace(/\bDB\b/gi, 'base de données')
  
  // Enlever les listes à puces et numéros
  cleaned = cleaned.replace(/^[\s]*[•\-\*]\s+/gm, '') // • item -> item
  cleaned = cleaned.replace(/^\d+\.\s+/gm, '') // 1. item -> item
  
  // Nettoyer les espaces multiples
  cleaned = cleaned.replace(/\s+/g, ' ')
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n') // Max 2 sauts de ligne
  
  // Enlever les caractères spéciaux qui peuvent causer des problèmes
  cleaned = cleaned.replace(/[^\w\s\.,!?;:()\-'àâäéèêëïîôùûüÿç]/gi, ' ')
  
  return cleaned.trim()
}

/**
 * Parle le texte donné avec la synthèse vocale
 * 
 * @param text Texte à prononcer
 * @param options Options de synthèse vocale
 * @returns Promise qui se résout quand la lecture est terminée
 */
export function speakText(
  text: string,
  options: SpeechSynthesisOptions = {}
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!isSpeechSynthesisSupported()) {
      reject(new Error("Synthèse vocale non supportée par votre navigateur"))
      return
    }
    
    // Arrêter toute lecture en cours
    window.speechSynthesis.cancel()
    
    // Nettoyer le texte pour améliorer la prononciation
    const cleanedText = cleanTextForSpeech(text)
    
    // Si le texte nettoyé est vide, ne rien faire
    if (!cleanedText || cleanedText.trim().length === 0) {
      resolve()
      return
    }
    
    const utterance = new SpeechSynthesisUtterance(cleanedText)
    
    // Configuration par défaut - optimisée pour une meilleure prononciation
    utterance.lang = options.lang || "fr-FR"
    utterance.pitch = options.pitch ?? 1.0
    utterance.rate = options.rate ?? 0.9 // Légèrement plus lent pour une meilleure compréhension
    utterance.volume = options.volume ?? 1.0
    
    // Sélectionner la meilleure voix française disponible
    if (options.voice) {
      utterance.voice = options.voice
    } else {
      const voices = window.speechSynthesis.getVoices()
      
      // Priorité 1: Voix française locale (meilleure qualité)
      let frenchVoice = voices.find(
        (voice) => voice.lang.startsWith("fr") && voice.localService && !voice.name.includes("Google")
      )
      
      // Priorité 2: Voix française native (sans Google)
      if (!frenchVoice) {
        frenchVoice = voices.find(
          (voice) => voice.lang.startsWith("fr") && !voice.name.includes("Google")
        )
      }
      
      // Priorité 3: N'importe quelle voix française
      if (!frenchVoice) {
        frenchVoice = voices.find((voice) => voice.lang.startsWith("fr"))
      }
      
      if (frenchVoice) {
        utterance.voice = frenchVoice
      }
    }
    
    let iosKeepAlive: ReturnType<typeof setInterval> | null = null
    const isIOS =
      typeof navigator !== "undefined" &&
      /iPhone|iPad|iPod/i.test(navigator.userAgent)

    utterance.onstart = () => {
      if (isIOS) {
        iosKeepAlive = setInterval(() => {
          window.speechSynthesis.pause()
          window.speechSynthesis.resume()
        }, 100)
      }
    }

    utterance.onend = () => {
      if (iosKeepAlive) {
        clearInterval(iosKeepAlive)
        iosKeepAlive = null
      }
      resolve()
    }
    
    utterance.onerror = (event) => {
      if (iosKeepAlive) {
        clearInterval(iosKeepAlive)
        iosKeepAlive = null
      }
      // Ignorer l'erreur "interrupted" car c'est normal quand on annule une lecture
      // pour en commencer une nouvelle (comportement attendu)
      if (event.error === "interrupted") {
        resolve() // Résoudre silencieusement car c'est un comportement attendu
        return
      }
      
      // Ignorer "not-allowed" - cela peut arriver si le navigateur bloque la synthèse
      // sans interaction utilisateur (politique de sécurité)
      if (event.error === "not-allowed") {
        resolve() // Résoudre silencieusement, l'utilisateur peut réessayer manuellement
        return
      }
      
      // Rejeter seulement les vraies erreurs
      reject(new Error(`Erreur lors de la synthèse vocale: ${event.error}`))
    }
    
    const speakUtterance = () => {
      window.speechSynthesis.speak(utterance)
    }

    // Attendre que les voix soient chargées
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = () => {
        const voices = window.speechSynthesis.getVoices()
        const frenchVoice = voices.find(
          (voice) => voice.lang.startsWith("fr") && voice.localService
        ) || voices.find((voice) => voice.lang.startsWith("fr"))
        
        if (frenchVoice) {
          utterance.voice = frenchVoice
        }
        
        speakUtterance()
      }
    } else {
      speakUtterance()
    }
  })
}

type ExtraSpeechStopHandler = () => void
let extraSpeechStopHandler: ExtraSpeechStopHandler | null = null

/** Enregistre un arrêt complémentaire (ex. élément <audio> TTS serveur). */
export function registerExtraSpeechStopHandler(handler: ExtraSpeechStopHandler): void {
  extraSpeechStopHandler = handler
}

/**
 * Arrête la synthèse vocale en cours (navigateur + audio serveur si enregistré).
 */
export function stopSpeechSynthesis(): void {
  extraSpeechStopHandler?.()
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel()
  }
}

/**
 * Obtient la liste des voix disponibles
 */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) {
    return []
  }
  
  return window.speechSynthesis.getVoices()
}

/**
 * Obtient les voix françaises disponibles
 */
export function getFrenchVoices(): SpeechSynthesisVoice[] {
  const voices = getAvailableVoices()
  return voices.filter((voice) => voice.lang.startsWith("fr"))
}

/**
 * Obtient la meilleure voix française disponible
 */
export function getBestFrenchVoice(): SpeechSynthesisVoice | null {
  const voices = getAvailableVoices()
  
  // Priorité 1: Voix française locale (meilleure qualité, pas Google)
  let bestVoice = voices.find(
    (voice) => voice.lang.startsWith("fr") && voice.localService && !voice.name.includes("Google")
  )
  
  // Priorité 2: Voix française native (sans Google)
  if (!bestVoice) {
    bestVoice = voices.find(
      (voice) => voice.lang.startsWith("fr") && !voice.name.includes("Google")
    )
  }
  
  // Priorité 3: N'importe quelle voix française
  if (!bestVoice) {
    bestVoice = voices.find((voice) => voice.lang.startsWith("fr"))
  }
  
  return bestVoice || null
}

