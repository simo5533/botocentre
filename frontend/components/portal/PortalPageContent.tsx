"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { cn } from "@/lib/utils"

export interface PortalPageContentProps {
  title: string
  subtitle?: ReactNode
  backHref?: string
  backLabel?: string
  actions?: ReactNode
  leading?: ReactNode
  children: ReactNode
  className?: string
}

export function PortalPageContent({
  title,
  subtitle,
  backHref,
  backLabel = "Retour",
  actions,
  leading,
  children,
  className,
}: PortalPageContentProps) {
  return (
    <div className={cn("space-y-6", className)}>
      {backHref && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {leading ? (
            <div className="flex items-start gap-3">
              <div className="shrink-0">{leading}</div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
                {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
              {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
            </>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <PageEnter className="space-y-6">{children}</PageEnter>
    </div>
  )
}
