// GET /api/chat/suggestions - Retourne des suggestions de questions rapides
import { type NextRequest } from "next/server"
import { successResponse } from "@/lib/api-response"
import { getCached, setCached } from "@/lib/redis"
import { withErrorHandling, logRequest } from "@/lib/api/api-middleware"

const SUGGESTIONS = [
  "Comment générer une attestation de scolarité ?",
  "Quelles sont les étapes pour l'inscription ou la réinscription ?",
  "Comment justifier une absence ?",
  "Comment consulter ou contester mes notes ?",
  "Où consulter le calendrier (examens, vacances) ?",
  "Je suis enseignant, comment saisir les notes de mes classes ?",
  "Quand sont les prochaines inscriptions ?",
  "Comment obtenir un relevé de notes ?",
  "Quels documents sont nécessaires pour la réinscription ?",
  "Comment contacter le service scolarité ?",
] as const

async function getSuggestionsHandler(req: NextRequest) {
  logRequest(req, "/api/chat/suggestions")

  // Check cache first (suggestions are static, cache for 1 hour)
  const cacheKey = "chat:suggestions"
  const cached = await getCached<{ suggestions: string[] }>(cacheKey)

  if (cached) {
    return successResponse(cached)
  }

  const response = { suggestions: [...SUGGESTIONS] }

  // Cache for 1 hour (3600 seconds)
  await setCached(cacheKey, response, 3600)

  return successResponse(response)
}

export const GET = withErrorHandling(getSuggestionsHandler, "/api/chat/suggestions")

