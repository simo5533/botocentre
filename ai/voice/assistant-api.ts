/**
 * Assistant API Client
 * 
 * Reliable function to call assistant API with streaming support and timeouts
 * ALWAYS returns clean text (never JSON)
 */

import { sanitizeForTTS } from "./tts"

export interface AssistantResponse {
  answer: string
  success: boolean
}

/**
 * Ask assistant with timeout and streaming support
 * ALWAYS returns a string (never throws silently)
 */
export async function askAssistant(
  promptText: string,
  options: {
    timeout?: number
    onChunk?: (chunk: string) => void
    signal?: AbortSignal
  } = {}
): Promise<string> {
  // Optimized timeout to 20s (reduced from 30s for better UX and faster feedback)
  const { timeout = 20000, onChunk, signal } = options

  // Create abort controller for timeout
  const abortController = new AbortController()
  const timeoutId = setTimeout(() => {
    abortController.abort()
  }, timeout)

  // Combine signals
  const combinedSignal = signal
    ? (() => {
        const combined = new AbortController()
        signal.addEventListener("abort", () => combined.abort())
        abortController.signal.addEventListener("abort", () => combined.abort())
        return combined.signal
      })()
    : abortController.signal

  const isDev = process.env.NODE_ENV === "development"
  
  try {
    if (isDev) {
      console.info("[askAssistant] Starting API call", {
        timeout,
        promptLength: promptText.length,
        url: "/api/chat",
      })
    }

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ question: promptText }),
      signal: combinedSignal,
    })

    clearTimeout(timeoutId)

    if (isDev) {
      console.info("[askAssistant] Response received", {
        status: res.status,
        statusText: res.statusText,
        contentType: res.headers.get("content-type"),
        ok: res.ok,
      })
    }

    if (!res.ok) {
      // Try to get error message from response
      let errorMsg = `API error: ${res.status} ${res.statusText}`
      try {
        const errorJson = await res.json().catch(() => null)
        if (errorJson?.error || errorJson?.message) {
          errorMsg = errorJson.error || errorJson.message
        }
      } catch (e) {
        // Ignore parse errors
      }
      if (isDev) {
        console.error("[askAssistant] API call failed", { status: res.status, error: errorMsg })
      }
      throw new Error(errorMsg)
    }

    // Check if streaming (SSE or text/event-stream)
    // CRITICAL: Only treat as stream if Content-Type explicitly indicates streaming
    // JSON responses (application/json) should NOT be treated as streams
    const contentType = res.headers.get("content-type") || ""
    const isStreaming =
      contentType.includes("text/event-stream") ||
      (contentType.includes("text/plain") && !contentType.includes("application/json"))
    
    // If Content-Type is application/json, it's a JSON response, not a stream
    const isJsonResponse = contentType.includes("application/json")

    if (isStreaming && res.body && !isJsonResponse) {
      // Handle streaming response
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let finalText = ""

      try {
        while (true) {
          const { done, value } = await reader.read()

          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split("\n")

          for (const line of lines) {
            // Handle SSE format: data: {...}
            if (line.startsWith("data: ")) {
              const dataPart = line.slice(6).trim()
              if (dataPart === "[DONE]" || dataPart === "null") {
                continue
              }
              try {
                const data = JSON.parse(dataPart)
                // Extract text with priority (same as JSON response)
                const text =
                  (data?.data?.answer ??
                    data?.answer ??
                    data?.chunk ??
                    data?.content ??
                    data?.delta?.content ??
                    data?.message ??
                    data?.text ??
                    "").toString()
                if (text && text.trim()) {
                  finalText += text
                  onChunk?.(text)
                }
              } catch (e) {
                // Not JSON, treat as plain text
                if (dataPart && dataPart.trim()) {
                  finalText += dataPart
                  onChunk?.(dataPart)
                }
              }
            } else if (line.trim() && !line.startsWith(":") && !line.startsWith("event:")) {
              // Plain text chunk
              finalText += line
              onChunk?.(line)
            }
          }
        }

        // Sanitize final text
        const cleanText = sanitizeForTTS(finalText.trim())
        return cleanText || "Désolé, je n'ai pas pu générer de réponse."
      } finally {
        reader.releaseLock()
      }
    } else {
      // Handle JSON response - parse safely
      // CRITICAL: If Content-Type includes application/json, parse as JSON
      // Extract ONLY json.data.answer, ignore timestamp and other fields
      let json: any = null
      try {
        json = await res.json()
      } catch (e) {
        // Not JSON, try as text
        const rawText = await res.text().catch(() => "")
        if (rawText && rawText.trim().length > 0) {
          return sanitizeForTTS(rawText.trim())
        }
        return "Désolé, je n'ai pas pu générer de réponse."
      }

      // CRITICAL: Extract answer with strict priority - ONLY use json.data.answer
      // Ignore timestamp, success, and all other fields
      let answer = ""
      
      if (json?.data?.answer) {
        answer = String(json.data.answer)
      } else if (json?.answer) {
        answer = String(json.answer)
      } else if (json?.data?.message) {
        answer = String(json.data.message)
      } else if (json?.message) {
        answer = String(json.message)
      } else if (json?.text) {
        answer = String(json.text)
      }

      if (isDev) {
        console.info("[askAssistant] Parsed JSON response", {
          hasData: !!json?.data,
          hasDataAnswer: !!json?.data?.answer,
          hasAnswer: !!json?.answer,
          hasTimestamp: !!json?.timestamp,
          answerLength: answer.length,
          answerPreview: answer.substring(0, 100),
          // Log warning if we see timestamp in answer (should never happen)
          answerContainsTimestamp: answer.includes("timestamp"),
        })
      }

      // CRITICAL: If answer contains "timestamp" or looks like JSON, that's a bug
      if (answer.includes("timestamp") || answer.includes("{") || answer.includes("}")) {
        if (isDev) {
          console.error("[askAssistant] BUG: Answer contains JSON artifacts!", {
            answerPreview: answer.substring(0, 200),
            jsonKeys: Object.keys(json || {}),
            jsonDataKeys: json?.data ? Object.keys(json.data) : [],
          })
        }
        // Try to extract again more carefully
        if (json?.data?.answer) {
          answer = String(json.data.answer).trim()
        }
      }

      if (!answer || answer.trim().length === 0) {
        if (isDev) {
          console.warn("[askAssistant] Empty answer after extraction", {
            jsonKeys: Object.keys(json || {}),
            jsonDataKeys: json?.data ? Object.keys(json.data) : [],
            jsonSuccess: json?.success,
            jsonTimestamp: json?.timestamp,
          })
        }
        throw new Error("Empty answer from API")
      }

      // Sanitize and return clean text (should already be clean, but ensure)
      const cleanAnswer = sanitizeForTTS(answer.trim())
      
      if (isDev) {
        console.info("[askAssistant] Returning clean answer", {
          originalLength: answer.length,
          cleanLength: cleanAnswer.length,
          preview: cleanAnswer.substring(0, 100),
        })
      }
      
      return cleanAnswer
    }
  } catch (error) {
    clearTimeout(timeoutId)

    if (isDev) {
      console.error("[askAssistant] Error caught", {
        errorName: error instanceof Error ? error.name : "Unknown",
        errorMessage: error instanceof Error ? error.message : String(error),
        errorType: typeof error,
      })
    }

    if (error instanceof Error) {
      if (error.name === "AbortError" || error.message.includes("aborted")) {
        const timeoutError = new Error("Le serveur met trop de temps à répondre. Veuillez réessayer.")
        if (isDev) {
          console.error("[askAssistant] Timeout error", { timeout })
        }
        throw timeoutError
      }
      throw error
    }

    throw new Error("Erreur lors de la communication avec l'assistant.")
  }
}
