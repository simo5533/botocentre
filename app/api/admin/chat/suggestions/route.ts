import { type NextRequest } from "next/server"
import { successResponse } from "@/lib/api-response"
import { requireAdmin } from "@/lib/admin-auth"
import { errorResponse } from "@/lib/api-response"

const SUGGESTIONS = [
  "Comment utiliser le panneau admin BotoSchool ?",
  "Comment ajouter un nouvel étudiant ?",
  "Où gérer les absences et les justifier ?",
  "Comment créer une classe et l'emploi du temps ?",
  "Où valider les demandes d'attestations ?",
  "Comment fonctionne le transport scolaire et le GPS bus ?",
  "Quelles rubriques sont accessibles au secrétariat ?",
  "Liste toutes les sections du menu admin",
  "Comment publier une annonce Orientation & Concours ?",
  "Où archiver les effectifs en fin d'année ?",
] as const

export async function GET(_req: NextRequest) {
  try {
    await requireAdmin()
    return successResponse({ suggestions: [...SUGGESTIONS] })
  } catch {
    return errorResponse("Authentification admin requise", 401, "UNAUTHORIZED")
  }
}
