"use client"

import { Calculator, Sparkles } from "lucide-react"

/** Icône Bot comptable — lecture comptabilité + assistant automatisé (distinct de l’Agent IA). */
export function TreasuryComptableBotIcon() {
  return (
    <span className="admin-treasury-bot__icon admin-treasury-bot__icon--comptable" aria-hidden="true">
      <Calculator className="admin-treasury-bot__icon-calculator" strokeWidth={2.25} />
      <span className="admin-treasury-bot__icon-automation">
        <Sparkles className="h-2.5 w-2.5" strokeWidth={2.5} />
      </span>
    </span>
  )
}
