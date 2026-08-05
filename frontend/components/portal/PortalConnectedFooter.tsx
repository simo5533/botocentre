"use client"

import { SocialLinksBar } from "@/frontend/components/SocialLinksBar"
import { cn } from "@/lib/utils"

type PortalConnectedFooterProps = {
  className?: string
  showCopyright?: boolean
}

/** Pied de page des portails connectés — réseaux sociaux en bas de page. */
export function PortalConnectedFooter({
  className,
  showCopyright = true,
}: PortalConnectedFooterProps) {
  return (
    <footer
      className={cn(
        "portal-connected-footer shrink-0 border-t border-[var(--bs-border)] bg-[var(--bs-section-bg)]/80 px-4 py-4 backdrop-blur-sm",
        "pb-[max(1rem,env(safe-area-inset-bottom))]",
        className,
      )}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-3">
        <SocialLinksBar iconClassName="h-4 w-4" />
        {showCopyright && (
          <p className="text-center text-xs text-[#64748B]">
            © {new Date().getFullYear()} BotoSchool
          </p>
        )}
      </div>
    </footer>
  )
}
