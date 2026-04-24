/**
 * Chat Pro Performance Utilities
 * 
 * Performance monitoring and optimization helpers
 */

/**
 * Debounce function for performance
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
 * Throttle function for performance
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean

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
 * Lazy load component
 */
export function lazyLoadComponent<T>(
  importFn: () => Promise<{ default: T }>
): Promise<T> {
  return importFn().then((module) => module.default)
}

/**
 * Check if component should be lazy loaded based on viewport
 */
export function shouldLazyLoad(): boolean {
  if (typeof window === 'undefined') return false
  return window.innerWidth < 768 // Mobile
}

/**
 * Performance monitor
 */
export class PerformanceMonitor {
  private static marks: Map<string, number> = new Map()

  static mark(name: string): void {
    if (typeof performance !== 'undefined' && performance.mark) {
      performance.mark(name)
      this.marks.set(name, performance.now())
    }
  }

  static measure(name: string, startMark: string, endMark: string): number | null {
    if (typeof performance !== 'undefined' && performance.measure) {
      try {
        performance.measure(name, startMark, endMark)
        const start = this.marks.get(startMark)
        const end = this.marks.get(endMark)
        if (start && end) {
          return end - start
        }
      } catch (error) {
        console.warn('Performance measure failed:', error)
      }
    }
    return null
  }

  static clearMarks(): void {
    if (typeof performance !== 'undefined' && performance.clearMarks) {
      performance.clearMarks()
    }
    this.marks.clear()
  }
}

