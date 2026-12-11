/**
 * Admin Authentication Constants
 * 
 * Shared constants for admin authentication
 */

export const ADMIN_AUTH_COOKIE = 'admin-token'


/** Rôles admis dans le portail administratif, vérifiés également à chaque session. */
export function canAccessAdminPortal(role: string | null | undefined): boolean {
  return ["ADMIN", "SUPER_ADMIN", "SCOLARITE", "STAFF"].includes(role?.toUpperCase() ?? "")
}
