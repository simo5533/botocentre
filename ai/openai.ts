/**
 * Configuration OpenAI pour l'Assistant Scolarité
 * 
 * Ce module initialise le client OpenAI et gère la configuration de l'API.
 * Si OPENAI_API_KEY n'est pas définie, un avertissement est affiché mais
 * l'application continue de fonctionner avec un fallback.
 */

import OpenAI from "openai"
import { env } from "@/lib/env"

// OpenAI configuration constants (optimized for GPT-5.2 level responses)
// Enhanced for better reasoning and comprehensive answers
export const OPENAI_CONFIG = {
  model: "gpt-4o-mini" as const, // Can be upgraded to gpt-4o or gpt-4-turbo for better quality
  temperature: 0.3, // Slightly increased for more natural, thoughtful responses
  max_tokens: 1200, // Increased for comprehensive answers (was 700)
  top_p: 0.95, // Nucleus sampling for better quality
  frequency_penalty: 0.1, // Reduce repetition
  presence_penalty: 0.1, // Encourage diverse topics
} as const

// Initialize OpenAI client only if API key is present
// This prevents errors when the key is missing
if (!env.OPENAI_API_KEY) {
  console.warn("[openai] OPENAI_API_KEY is not set. Chat API will use fallback answers.")
} else {
  console.log("[openai] OpenAI client initialized successfully", {
    model: OPENAI_CONFIG.model,
    temperature: OPENAI_CONFIG.temperature,
  })
}

export const openai = env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: env.OPENAI_API_KEY })
  : null

