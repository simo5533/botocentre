/**
 * Admin Panel Layout (Server Component)
 * 
 * Protected layout with server-side session guard
 * This is the final security layer - redirects to login if not authenticated
 */

import { requireAdminSession } from '@/lib/admin/session'
import { AdminProviders } from './providers'
import { ClientShell } from './client-shell'
import { PageTransition } from '@/frontend/components/admin-ui/PageTransition'

// Force dynamic rendering to prevent caching
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Server-side session guard - redirects to /admin/login if not authenticated
  const session = await requireAdminSession()

  return (
    <AdminProviders>
      <ClientShell session={session}>
        <PageTransition>{children}</PageTransition>
      </ClientShell>
    </AdminProviders>
  )
}

