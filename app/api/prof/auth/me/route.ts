import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireProfessor()
    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, department: true, modules: true },
    })
    if (!admin) return errorResponse("Professeur introuvable", 404)
    return successResponse({ prof: admin })
  } catch {
    return errorResponse("Non authentifié", 401)
  }
}
