import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Tiret uniforme pour données absentes. */
export function PortalEmptyCell({ className }: { className?: string }) {
  return <span className={cn("portal-empty-dash", className)}>—</span>
}

export function PortalYesNoBadge({
  value,
  yesLabel = "Oui",
  noLabel = "Non",
}: {
  value: boolean
  yesLabel?: string
  noLabel?: string
}) {
  return (
    <span
      className={cn(
        "admin-table-badge",
        value ? "admin-table-badge--success" : "admin-table-badge--danger",
      )}
    >
      {value ? yesLabel : noLabel}
    </span>
  )
}

export function PortalStatusBadge({
  tone = "info",
  children,
  className,
}: {
  tone?: "success" | "danger" | "warning" | "info" | "paid" | "unpaid" | "pending"
  children: ReactNode
  className?: string
}) {
  const mapped =
    tone === "success" || tone === "paid"
      ? "admin-table-badge--success"
      : tone === "danger" || tone === "unpaid"
        ? "admin-table-badge--danger"
        : tone === "warning" || tone === "pending"
          ? "admin-table-badge--warning"
          : "admin-table-badge--info"

  return <span className={cn("admin-table-badge", mapped, className)}>{children}</span>
}
