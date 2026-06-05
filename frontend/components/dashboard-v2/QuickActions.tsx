/**
 * Quick Actions — cards plume horizontales (aligné admin)
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import {
  Calendar,
  FileText,
  FolderOpen,
  LifeBuoy,
  MessageSquare,
  type LucideIcon,
} from "lucide-react"
import { PortalHorizontalServiceCard } from "@/frontend/components/portal/design/PortalHorizontalServiceCard"
import type { ServiceFeatherTone } from "@/lib/portal-feather"
import { cn } from "@/lib/utils"
import type { QuickAction } from "@/lib/dashboard/mockData"

export interface QuickActionsProps {
  actions: QuickAction[]
  isLoading?: boolean
  className?: string
}

const ACTION_META: Record<
  string,
  { icon: LucideIcon; tone: ServiceFeatherTone }
> = {
  "create-attestation": { icon: FileText, tone: "blue" },
  "open-chat": { icon: MessageSquare, tone: "violet" },
  "view-documents": { icon: FolderOpen, tone: "amber" },
  calendar: { icon: Calendar, tone: "emerald" },
  support: { icon: LifeBuoy, tone: "rose" },
}

export const QuickActions = memo(function QuickActions({
  actions,
  isLoading = false,
  className,
}: QuickActionsProps) {
  const router = useRouter()

  if (isLoading) {
    return (
      <div className={cn("flex flex-col gap-[18px]", className)}>
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="portal-feather-card portal-card-split-layout admin-kpi-card-blue h-[5.5rem] animate-pulse"
          />
        ))}
      </div>
    )
  }

  const handleClick = (action: QuickAction) => {
    if (action.href.startsWith("/dashboard")) {
      const url = new URL(action.href, window.location.origin)
      const section = url.searchParams.get("section")
      if (section) router.push(`/dashboard?section=${section}`)
      else router.push(action.href)
    } else {
      router.push(action.href)
    }
  }

  return (
    <div className={cn("flex flex-col gap-[18px] sm:gap-5", className)}>
      {actions.map((action, index) => {
        const meta = ACTION_META[action.id] ?? { icon: FileText, tone: "blue" as const }
        return (
          <motion.div
            key={action.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.35 }}
          >
            <button
              type="button"
              onClick={() => handleClick(action)}
              className="block w-full text-left"
            >
              <PortalHorizontalServiceCard
                tone={meta.tone}
                icon={meta.icon}
                title={action.label}
                description={action.description}
              />
            </button>
          </motion.div>
        )
      })}
    </div>
  )
})
