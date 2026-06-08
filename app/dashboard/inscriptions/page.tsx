"use client"

import { ProtectedRoute } from "@/frontend/components/ProtectedRoute"
import { PortalSubpage } from "@/frontend/components/portal/PortalSubpage"
import { InscriptionsSection } from "@/frontend/components/dashboard"
import { PenTool } from "lucide-react"

export default function StudentInscriptionsPage() {
  return (
    <ProtectedRoute>
      <PortalSubpage
        title="Inscriptions"
        subtitle="Consultez et gérez vos inscriptions scolaires."
        backHref="/dashboard"
        backLabel="Retour au tableau de bord"
        leading={
          <span className="portal-section-leading-icon shrink-0" aria-hidden>
            <PenTool className="h-7 w-7 text-blue-600" strokeWidth={2} />
          </span>
        }
      >
        <InscriptionsSection />
      </PortalSubpage>
    </ProtectedRoute>
  )
}
