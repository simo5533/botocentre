/**
 * Client Admin Shell Wrapper
 * 
 * Wraps AdminShell to pass session data from server
 */

"use client"

import { AdminShell } from '@/components/admin-v2/AdminShell'
import type { AdminSession } from '@/lib/admin/session'

interface ClientShellProps {
  children: React.ReactNode
  session: AdminSession
}

export function ClientShell({ children, session }: ClientShellProps) {
  return (
    <AdminShell
      admin={{
        firstName: session.email.split('@')[0] || 'Admin',
        lastName: '',
        email: session.email,
        role: session.role,
      }}
    >
      {children}
    </AdminShell>
  )
}
