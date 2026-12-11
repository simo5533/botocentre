// GET /api/chat/suggestions - Retourne des suggestions de questions rapides
import { type NextRequest } from "next/server"
import { successResponse } from "@/lib/api-response"
import { getCached, setCached } from "@/lib/redis"
import { withErrorHandling, logRequest } from "@/lib/api/api-middleware"

const SUGGESTIONS = [
  "Comment utiliser BotoSchool ? Montre-moi le portail",
  "Où trouver mes notes sur le site ?",
  "Comment demander une attestation étape par étape ?",
  "Où voir mes absences ?",
  "Où voir les séances de mes groupes ?",
  "Où télécharger mon reçu de paiement ?",
  "Comment utiliser l'assistant sur le tableau de bord ?",
  "Quelles sont les sections du menu élève ?",
  "Comment justifier une absence ?",
  "Où consulter le calendrier des examens ?",
] as const

async function getSuggestionsHandler(req: NextRequest) {
  logRequest(req, "/api/chat/suggestions")

  const cacheKey = "chat:suggestions:centre:v3"
  const cached = await getCached<{ suggestions: string[] }>(cacheKey)

  if (cached) {
    return successResponse(cached)
  }

  const response = { suggestions: [...SUGGESTIONS] }

  await setCached(cacheKey, response, 3600)

  return successResponse(response)
}

export const GET = withErrorHandling(getSuggestionsHandler, "/api/chat/suggestions")
