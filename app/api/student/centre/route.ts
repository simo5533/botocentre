import { requireAuth } from '@/lib/auth'
import { getStudentCentreDossier } from '@/lib/centre/student-dossier'
import { successResponse, errorResponse } from '@/lib/api-response'
export async function GET() {
  try {
    const auth = await requireAuth()
    if (!auth.studentId) return errorResponse('Connexion élève requise', 401)
    return successResponse(await getStudentCentreDossier(auth.studentId))
  } catch {
    return errorResponse('Impossible de charger votre dossier centre', 500)
  }
}
