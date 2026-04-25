/**
 * Admin Audit Log Detail API Route
 * 
 * GET: Get detailed audit log entry
 * 
 * RBAC: Admin only
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/lib/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()

    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) {
      return errorResponse('ID invalide', 400, 'INVALID_ID')
    }

    const auditLog = await (prisma as any).auditLog.findUnique({
      where: { id },
    })

    if (!auditLog) {
      return errorResponse('Log d\'audit non trouvé', 404, 'AUDIT_LOG_NOT_FOUND')
    }

    return successResponse({ auditLog })
  } catch (error) {
    logger.error('[admin/audit-logs/[id]] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération du log d\'audit', 500)
  }
}

