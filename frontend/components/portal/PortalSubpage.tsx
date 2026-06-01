"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { cn } from "@/lib/utils"

const maxWidthClass = {
  lg: "max-w-lg",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
} as const

export interface PortalSubpageProps {
  title: string
  subtitle?: ReactNode
  backHref?: string
  backLabel?: string
  actions?: ReactNode
  /** Icône ou badge affiché à côté du titre dans l’en-tête */
  leading?: ReactNode
  maxWidth?: keyof typeof maxWidthClass
  children: ReactNode
  className?: string
  id?: string
}

export function PortalSubpage({
  title,
  subtitle,
  backHref,
  backLabel = "Retour",
  actions,
  leading,
  maxWidth = "5xl",
  children,
  className,
  id = "main-content",
}: PortalSubpageProps) {
  return (
    <main id={id} className={cn("portal-subpage", maxWidthClass[maxWidth], className)}>
      {backHref && (
        <Link href={backHref} className="portal-back-link animate-portal-fade-up">
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
          {backLabel}
        </Link>
      )}
      <PageHeader
        title={
          leading ? (
            <>
              {leading}
              <span>{title}</span>
            </>
          ) : (
            title
          )
        }
        subtitle={subtitle}
        actions={actions}
      />
      <PageEnter className="portal-section">{children}</PageEnter>
    </main>
  )
}
