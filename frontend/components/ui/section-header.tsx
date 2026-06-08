/**
 * En-tête de section — délègue au style admin (PortalSectionHeader).
 */
import type { LucideIcon } from "lucide-react"
import { PortalSectionHeader } from "@/frontend/components/portal/PortalSectionHeader"
import type { ServiceActionCardProps } from "@/frontend/components/admin-ui/ServiceActionCard"

interface SectionHeaderProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  actionCard?: Omit<ServiceActionCardProps, "index">
  className?: string
}

export function SectionHeader(props: SectionHeaderProps) {
  return <PortalSectionHeader {...props} />
}

