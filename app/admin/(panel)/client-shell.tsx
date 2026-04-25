/**
 * Client Admin Shell Wrapper
 * Passe la session au shell admin. Le rôle SCOLARITE (secrétaire) n'a pas accès à Personnel, Paramètres, Audit.
 */

"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AdminShell } from "@/frontend/components/admin-v2/AdminShell"
import type { AdminSession } from "@/lib/admin/session"

const SECRETARY_FORBIDDEN_PATHS = ["/admin/personnel", "/admin/settings", "/admin/audit-logs"]

interface ClientShellProps {
  children: React.ReactNode
  session: AdminSession
}

export function ClientShell({ children, session }: ClientShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const isSecretary = (session.role ?? "").toUpperCase() === "SCOLARITE"

  useEffect(() => {
    if (!isSecretary || !pathname) return
    if (SECRETARY_FORBIDDEN_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
      router.replace("/admin/dashboard")
    }
  }, [isSecretary, pathname, router])

  return (
    <AdminShell
      admin={{
        firstName: session.email.split("@")[0] || "Admin",
        lastName: "",
        email: session.email,
        role: session.role,
      }}
    >
      {children}
    </AdminShell>
  )
}
