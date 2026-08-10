/**
 * Client LLM local (Ollama / vLLM OpenAI-compatible).
 * Aucun appel vers OpenAI / Anthropic / Mistral Cloud.
 */

import { agentConfig } from "./config"

export interface LocalChatMessage {
  role: "system" | "user" | "assistant" | "tool"
  content: string
  name?: string
}

export interface LocalChatInput {
  messages: LocalChatMessage[]
  temperature?: number
  formatJson?: boolean
}

export interface LocalChatOutput {
  content: string
  model: string
  usedFallback: boolean
}

export interface LocalModelClient {
  chat(input: LocalChatInput): Promise<LocalChatOutput>
  isAvailable(): Promise<boolean>
}

function ollamaChatUrl(): string {
  const base = agentConfig.llm.baseUrl
  if (agentConfig.llm.provider === "vllm") {
    return `${base}/chat/completions`
  }
  return `${base}/api/chat`
}

async function chatOllama(input: LocalChatInput): Promise<LocalChatOutput> {
  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), agentConfig.llmTimeoutMs)
  try {
    const res = await fetch(ollamaChatUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: agentConfig.llm.model,
        stream: false,
        format: input.formatJson ? "json" : undefined,
        // Qwen3 : désactive le « thinking » pour accélérer et stabiliser le JSON
        think: false,
        options: { temperature: input.temperature ?? 0.2 },
        messages: input.messages.map((m) => ({
          role: m.role === "tool" ? "assistant" : m.role,
          content: m.content,
        })),
      }),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => "")
      throw new Error(`Ollama error ${res.status}: ${text.slice(0, 200)}`)
    }
    const data = (await res.json()) as {
      message?: { content?: string }
      response?: string
    }
    const content = data.message?.content ?? data.response ?? ""
    return { content, model: agentConfig.llm.model, usedFallback: false }
  } finally {
    clearTimeout(t)
  }
}

async function chatVllm(input: LocalChatInput): Promise<LocalChatOutput> {
  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), agentConfig.llmTimeoutMs)
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" }
    if (agentConfig.llm.apiKey) {
      headers.Authorization = `Bearer ${agentConfig.llm.apiKey}`
    }
    const res = await fetch(`${agentConfig.llm.baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: agentConfig.llm.model,
        temperature: input.temperature ?? 0.2,
        response_format: input.formatJson ? { type: "json_object" } : undefined,
        messages: input.messages.map((m) => ({
          role: m.role === "tool" ? "assistant" : m.role,
          content: m.content,
        })),
      }),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => "")
      throw new Error(`vLLM error ${res.status}: ${text.slice(0, 200)}`)
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const content = data.choices?.[0]?.message?.content ?? ""
    return { content, model: agentConfig.llm.model, usedFallback: false }
  } finally {
    clearTimeout(t)
  }
}

export const localModelClient: LocalModelClient = {
  async isAvailable() {
    try {
      const url =
        agentConfig.llm.provider === "vllm"
          ? `${agentConfig.llm.baseUrl}/models`
          : `${agentConfig.llm.baseUrl}/api/tags`
      const controller = new AbortController()
      const t = setTimeout(() => controller.abort(), 2500)
      const headers: Record<string, string> = {}
      if (agentConfig.llm.apiKey) headers.Authorization = `Bearer ${agentConfig.llm.apiKey}`
      const res = await fetch(url, { signal: controller.signal, headers })
      clearTimeout(t)
      return res.ok
    } catch {
      return false
    }
  },

  async chat(input) {
    if (agentConfig.llm.provider === "vllm") {
      return chatVllm(input)
    }
    return chatOllama(input)
  },
}
