/**
 * Admin Logout API Route
 */

import { type NextRequest, NextResponse } from "next/server"
import { clearAdminCookie } from "@/lib/admin/session"
import { requireAdmin } from "@/lib/admin-auth"
import { logAuthEvent } from "@/lib/audit"
import { getRequestMetadata } from "@/lib/api/request-helpers"
import { logger } from "@/lib/logger"

export async function POST(req: NextRequest) {
  try {
    // Get admin info before clearing auth (for audit)
    const admin = await requireAdmin().catch(() => null)
    const metadata = getRequestMetadata(req)
    
    const response = NextResponse.json({ success: true, message: 'Déconnexion réussie' })
    
    // Clear admin cookie using helper
    const cookieConfig = clearAdminCookie()
    response.cookies.set(cookieConfig.name, '', cookieConfig.options)
    
    // Log logout event (if admin was authenticated)
    if (admin) {
      logAuthEvent(
        'ADMIN',
        admin.adminId,
        'LOGOUT',
        metadata.ipAddress || undefined,
        metadata.userAgent || undefined,
        metadata.requestId
      ).catch((err: unknown) => {
        logger.error('[admin/logout] Failed to log audit', { error: err })
      })
    }
    
    return response
  } catch (error) {
    // Even if audit fails, return success for logout
    const response = NextResponse.json({ success: true, message: 'Déconnexion réussie' })
    const cookieConfig = clearAdminCookie()
    response.cookies.set(cookieConfig.name, '', cookieConfig.options)
    return response
  }
}

