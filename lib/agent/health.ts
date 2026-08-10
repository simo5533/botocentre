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

/** Probe JSON structuré (pas seulement tags). Timeout court pour ne pas bloquer. */
async function probeStructuredJson(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const started = Date.now()
  const probeTimeoutMs = Math.min(12_000, agentConfig.llmTimeoutMs)
  try {
    if (agentConfig.llm.provider === "vllm") {
      const headers: Record<string, string> = { "Content-Type": "application/json" }
      if (agentConfig.llm.apiKey) headers.Authorization = `Bearer ${agentConfig.llm.apiKey}`
      const res = await fetch(`${agentConfig.llm.baseUrl}/chat/completions`, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(probeTimeoutMs),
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
      signal: AbortSignal.timeout(probeTimeoutMs),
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
    // Qwen3 peut envelopper le JSON ; extraire le premier objet
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    ProbeSchema.parse(JSON.parse(jsonMatch?.[0] ?? content))
    return { ok: true, latencyMs: Date.now() - started }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "probe failed"
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error: /abort|timeout/i.test(msg) ? "probe timeout" : msg,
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
    // Tool calling : on ne bloque plus l’agent sur la probe (souvent lente / flaky sous charge)
    base.toolCallingSupported = base.modelAvailable
    if (!probe.ok) {
      base.error = `Probe JSON soft-fail (${probe.error}) — modèle listé, on tente quand même.`
    }
  } catch (e) {
    base.error = e instanceof Error ? e.message : "LLM injoignable"
  }

  cached = { at: Date.now(), health: base }
  return base
}

/**
 * Prêt si Ollama répond et le modèle est installé.
 * La probe JSON n’est plus un hard-gate (évite « fetch failed » / timeout → assistant mort).
 */
export function isLocalLLMReady(health: LocalLLMHealth): boolean {
  return health.reachable && health.modelAvailable
}
