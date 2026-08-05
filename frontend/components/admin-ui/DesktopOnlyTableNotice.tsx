"use client"

import { Monitor } from "lucide-react"
import { cn } from "@/lib/utils"

type DesktopOnlyTableNoticeProps = {
  /** Nom de la vue (ex. « bulletin », « emploi du temps ») */
  label?: string
  className?: string
}

/**
 * Bandeau informatif pour les tableaux admin denses
 * (bulletin, EDT…) conçus pour un usage sur ordinateur.
 */
export function DesktopOnlyTableNotice({
  label = "Ce tableau",
  className,
}: DesktopOnlyTableNoticeProps) {
  return (
    <p
      role="note"
      className={cn("admin-desktop-only-notice", className)}
    >
      <Monitor className="h-4 w-4 shrink-0" aria-hidden />
      <span>
        <strong>{label}</strong> est programmé pour la{" "}
        <strong>version PC uniquement</strong>. Sur téléphone ou tablette, utilisez le
        défilement horizontal pour consulter toutes les colonnes, ou ouvrez cette page
        depuis un ordinateur pour une lecture confortable.
      </span>
    </p>
  )
}
