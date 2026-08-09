/**
 * Santé LLM local — ne marque pas « disponible » sur un simple HTTP 200.
 */

import { z } from "zod"
import { agentConfig } from "./config"

export interface LocalLLMHealth {
  provider: "ollama" | "vllm"
  reachable: boolean
  modelAvailable: boolean
  latencyMs: number | null
  structuredOutputsSupported: boolean
  toolCallingSupported: boolean
  error?: string
}

const ProbeSchema = z
  .object({
    ok: z.literal(true),
    ping: z.string(),
  })
  .strict()

async function listOllamaModels(): Promise<string[]> {
  const res = await fetch(`${agentConfig.llm.baseUrl}/api/tags`, {
    signal: AbortSignal.timeout(4000),
  })
  if (!res.ok) throw new Error(`tags ${res.status}`)
  const data = (await res.json()) as { models?: Array<{ name?: string }> }
  return (data.models ?? []).map((m) => m.name ?? "").filter(Boolean)
}

async function listVllmModels(): Promise<string[]> {
  const headers: Record<string, string> = {}
  if (agentConfig.llm.apiKey) headers.Authorization = `Bearer ${agentConfig.llm.apiKey}`
  const res = await fetch(`${agentConfig.llm.baseUrl}/models`, {
    headers,
    signal: AbortSignal.timeout(4000),
  })
  if (!res.ok) throw new Error(`models ${res.status}`)
  const data = (await res.json()) as { data?: Array<{ id?: string }> }
  return (data.data ?? []).map((m) => m.id ?? "").filter(Boolean)
}

function modelMatches(available: string[], wanted: string): boolean {
  const w = wanted.toLowerCase()
  return available.some((n) => {
    const x = n.toLowerCase()
    return x === w || x.startsWith(`${w}:`) || x.includes(w)
  })
}

/** Probe JSON structuré (pas seulement tags). */
async function probeStructuredJson(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const started = Date.now()
  try {
    if (agentConfig.llm.provider === "vllm") {
      const headers: Record<string, string> = { "Content-Type": "application/json" }
      if (agentConfig.llm.apiKey) headers.Authorization = `Bearer ${agentConfig.llm.apiKey}`
      const res = await fetch(`${agentConfig.llm.baseUrl}/chat/completions`, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(agentConfig.llmTimeoutMs),
        body: JSON.stringify({
          model: agentConfig.llm.model,
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "user",
              content: 'Reply ONLY with JSON: {"ok":true,"ping":"pong"}',
            },
          ],
        }),
      })
      if (!res.ok) {
        return { ok: false, latencyMs: Date.now() - started, error: `vllm ${res.status}` }
      }
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
      const content = data.choices?.[0]?.message?.content ?? ""
      ProbeSchema.parse(JSON.parse(content))
      return { ok: true, latencyMs: Date.now() - started }
    }

    const res = await fetch(`${agentConfig.llm.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(agentConfig.llmTimeoutMs),
      body: JSON.stringify({
        model: agentConfig.llm.model,
        stream: false,
        format: "json",
        options: { temperature: 0 },
        messages: [
          {
            role: "user",
            content: 'Reply ONLY with JSON: {"ok":true,"ping":"pong"}',
          },
        ],
      }),
    })
    if (!res.ok) {
      return { ok: false, latencyMs: Date.now() - started, error: `ollama ${res.status}` }
    }
    const data = (await res.json()) as { message?: { content?: string } }
    const content = data.message?.content ?? ""
    ProbeSchema.parse(JSON.parse(content))
    return { ok: true, latencyMs: Date.now() - started }
  } catch (e) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error: e instanceof Error ? e.message : "probe failed",
    }
  }
}

let cached: { at: number; health: LocalLLMHealth } | null = null
/** Court TTL : un Ollama relancé doit être re-détecté vite (évite « fetch failed » stale). */
const CACHE_MS = 5_000

export async function checkLocalLLMHealth(opts?: { force?: boolean }): Promise<LocalLLMHealth> {
  if (!opts?.force && cached && Date.now() - cached.at < CACHE_MS) {
    return cached.health
  }

  const provider = agentConfig.llm.provider
  const base: LocalLLMHealth = {
    provider,
    reachable: false,
    modelAvailable: false,
    latencyMs: null,
    structuredOutputsSupported: false,
    /** Ollama/vLLM supportent le tool calling ; non prouvé ici sans schéma outil réel. */
    toolCallingSupported: false,
  }

  try {
    const models = provider === "vllm" ? await listVllmModels() : await listOllamaModels()
    base.reachable = true
    base.modelAvailable = modelMatches(models, agentConfig.llm.model)
    if (!base.modelAvailable) {
      base.error = `Modèle « ${agentConfig.llm.model} » introuvable. Disponibles : ${models.slice(0, 8).join(", ") || "(aucun)"}`
      cached = { at: Date.now(), health: base }
      return base
    }

    const probe = await probeStructuredJson()
    base.latencyMs = probe.latencyMs
    base.structuredOutputsSupported = probe.ok
    base.toolCallingSupported = probe.ok // proxy : JSON OK ⇒ pipeline utilisable ; tool calling natif non prouvé
    if (!probe.ok) {
      base.error = probe.error || "Échec probe JSON structuré"
    }
  } catch (e) {
    base.error = e instanceof Error ? e.message : "LLM injoignable"
  }

  cached = { at: Date.now(), health: base }
  return base
}

export function isLocalLLMReady(health: LocalLLMHealth): boolean {
  return health.reachable && health.modelAvailable && health.structuredOutputsSupported
}
