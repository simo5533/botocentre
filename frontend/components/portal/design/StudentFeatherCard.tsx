"use client"

import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import type { KpiFeatherVariant, ServiceFeatherTone } from "@/lib/portal-feather"
import { cn } from "@/lib/utils"
import { Card } from "@/frontend/components/ui/card"

export type StudentFeatherTone = KpiFeatherVariant | ServiceFeatherTone

const TONE_KPI_CLASS: Record<KpiFeatherVariant, string> = {
  blue: "admin-kpi-card-blue",
  purple: "admin-kpi-card-purple",
  orange: "admin-kpi-card-orange",
}

const TONE_SERVICE_CLASS: Record<ServiceFeatherTone, string> = {
  blue: "portal-service-card-tone-blue",
  amber: "portal-service-card-tone-amber",
  rose: "portal-service-card-tone-rose",
  violet: "portal-service-card-tone-violet",
  emerald: "portal-service-card-tone-emerald",
}

function toneClass(tone: StudentFeatherTone): string {
  if (tone === "blue" || tone === "purple" || tone === "orange") return TONE_KPI_CLASS[tone]
  return TONE_SERVICE_CLASS[tone]
}

type StudentFeatherCardProps = {
  children: ReactNode
  className?: string
  tone?: StudentFeatherTone
  showChevron?: boolean
  onClick?: () => void
}

/** Card portail étudiant — même plume horizontale que l’admin */
export function StudentFeatherCard({
  children,
  className,
  tone = "blue",
  showChevron = false,
  onClick,
}: StudentFeatherCardProps) {
  return (
    <Card
      className={cn(
        "portal-feather-card portal-card-split-layout group flex h-full w-full min-w-0 flex-row overflow-hidden border-0 p-0 shadow-none",
        toneClass(tone),
        onClick && "cursor-pointer",
        className,
      )}
      onClick={onClick}
    >
      <div className="portal-student-card-body admin-kpi-card-body">{children}</div>
      <PortalCardFeatherPanel tone={tone} size="service">
        {showChevron ? (
          <span className="admin-kpi-chevron arrow-button" aria-hidden>
            <ChevronRight className="h-4 w-4" />
          </span>
        ) : null}
      </PortalCardFeatherPanel>
    </Card>
  )
}
