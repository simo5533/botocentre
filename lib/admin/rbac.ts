/**
 * Role-Based Access Control (RBAC)
 * 
 * Permission system for admin roles
 */

export type AdminRole = 'admin' | 'super_admin' | 'scolarite' | 'staff'

export type Permission =
  | 'students:read'
  | 'students:write'
  | 'students:delete'
  | 'attestations:read'
  | 'attestations:write'
  | 'attestations:delete'
  | 'messages:read'
  | 'messages:write'
  | 'kb:read'
  | 'kb:write'
  | 'kb:delete'
  | 'settings:read'
  | 'settings:write'

// Role permissions mapping
const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  super_admin: [
    'students:read',
    'students:write',
    'students:delete',
    'attestations:read',
    'attestations:write',
    'attestations:delete',
    'messages:read',
    'messages:write',
    'kb:read',
    'kb:write',
    'kb:delete',
    'settings:read',
    'settings:write',
  ],
  admin: [
    'students:read',
    'students:write',
    'attestations:read',
    'attestations:write',
    'messages:read',
    'messages:write',
    'kb:read',
    'kb:write',
    'settings:read',
  ],
  scolarite: [
    'students:read',
    'students:write',
    'attestations:read',
    'attestations:write',
    'messages:read',
    'kb:read',
  ],
  staff: [
    'students:read',
    'attestations:read',
    'messages:read',
    'kb:read',
  ],
}

/**
 * Check if a role has a specific permission
 */
export function can(role: string): {
  access: (permission: Permission) => boolean
} {
  const normalizedRole = role.toLowerCase() as AdminRole
  const permissions = ROLE_PERMISSIONS[normalizedRole] || []

  return {
    access: (permission: Permission) => {
      return permissions.includes(permission)
    },
  }
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role: string): Permission[] {
  const normalizedRole = role.toLowerCase() as AdminRole
  return ROLE_PERMISSIONS[normalizedRole] || []
}
