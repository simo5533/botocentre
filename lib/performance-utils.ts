/**
 * Utilitaires d'optimisation de performance
 * 
 * Fournit des fonctions pour le debouncing, throttling, et la mise en cache
 */

/**
 * Debounce function - Retarde l'exécution d'une fonction jusqu'à ce qu'un certain temps se soit écoulé
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null
      func(...args)
    }

    if (timeout) {
      clearTimeout(timeout)
    }
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function - Limite l'exécution d'une fonction à une fois par période
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean = false

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => {
        inThrottle = false
      }, limit)
    }
  }
}

/**
 * Cache simple en mémoire avec expiration
 */
class SimpleCache<T> {
  private cache: Map<string, { value: T; expires: number }> = new Map()
  private defaultTTL: number

  constructor(defaultTTL: number = 60000) {
    this.defaultTTL = defaultTTL
  }

  set(key: string, value: T, ttl?: number): void {
    const expires = Date.now() + (ttl || this.defaultTTL)
    this.cache.set(key, { value, expires })
  }

  get(key: string): T | null {
    const item = this.cache.get(key)
    if (!item) return null

    if (Date.now() > item.expires) {
      this.cache.delete(key)
      return null
    }

    return item.value
  }

  has(key: string): boolean {
    const item = this.cache.get(key)
    if (!item) return false

    if (Date.now() > item.expires) {
      this.cache.delete(key)
      return false
    }

    return true
  }

  delete(key: string): void {
    this.cache.delete(key)
  }

  clear(): void {
    this.cache.clear()
  }

  // Nettoie les entrées expirées
  cleanup(): void {
    const now = Date.now()
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expires) {
        this.cache.delete(key)
      }
    }
  }
}

// Cache global pour les réponses FAQ
export const faqCache = new SimpleCache<string>(300000) // 5 minutes

// Cache global pour les analyses d'intention
export const intentCache = new SimpleCache<{ intent: string; confidence: number }>(60000) // 1 minute

/**
 * Génère une clé de cache à partir d'une question
 */
export function generateCacheKey(question: string, userType: string): string {
  const normalized = question.toLowerCase().trim().replace(/\s+/g, " ")
  return `chat:${userType}:${normalized.substring(0, 100)}`
}

/**
 * Lazy load helper - Charge une fonction seulement quand elle est appelée
 */
export function lazyLoad<T>(
  loader: () => Promise<T>
): () => Promise<T> {
  let promise: Promise<T> | null = null

  return () => {
    if (!promise) {
      promise = loader()
    }
    return promise
  }
}

/**
 * Batch requests - Regroupe plusieurs requêtes en une seule
 */
export class RequestBatcher<T, R> {
  private batch: Array<{ item: T; resolve: (value: R) => void; reject: (error: Error) => void }> = []
  private batchTimeout: NodeJS.Timeout | null = null
  private readonly batchSize: number
  private readonly batchDelay: number
  private readonly processor: (items: T[]) => Promise<R[]>

  constructor(
    processor: (items: T[]) => Promise<R[]>,
    batchSize: number = 10,
    batchDelay: number = 100
  ) {
    this.processor = processor
    this.batchSize = batchSize
    this.batchDelay = batchDelay
  }

  async add(item: T): Promise<R> {
    return new Promise((resolve, reject) => {
      this.batch.push({ item, resolve, reject })

      if (this.batch.length >= this.batchSize) {
        this.processBatch()
      } else if (!this.batchTimeout) {
        this.batchTimeout = setTimeout(() => {
          this.processBatch()
        }, this.batchDelay)
      }
    })
  }

  private async processBatch(): Promise<void> {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout)
      this.batchTimeout = null
    }

    if (this.batch.length === 0) return

    const currentBatch = this.batch.splice(0, this.batchSize)

    try {
      const items = currentBatch.map((b) => b.item)
      const results = await this.processor(items)

      currentBatch.forEach((batch, index) => {
        batch.resolve(results[index])
      })
    } catch (error) {
      currentBatch.forEach((batch) => {
        batch.reject(error instanceof Error ? error : new Error(String(error)))
      })
    }
  }
}

